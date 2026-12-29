import hashlib
import os
import secrets
from typing import Annotated, Literal

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import get_db

router = APIRouter(tags=["Sessions"])
COOKIE = "campuspulse_session"
SECURE = os.getenv("VERCEL") == "1" or os.getenv("COOKIE_SECURE", "false").lower() == "true"
LIFETIME = 8 * 60 * 60
hasher = PasswordHasher()
dummy_hash = hasher.hash(secrets.token_hex(32))

DB = Annotated[Session, Depends(get_db, scope="function")]
Token = Annotated[str | None, Cookie(alias=COOKIE, max_length=128)]
Role = Literal["student", "faculty", "management"]


class Login(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=1, max_length=150)
    password: str = Field(min_length=1, max_length=512)
    role: Role | None = None


class User(BaseModel):
    id: int
    full_name: str
    email: str
    role: Role


def digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def current_user(db: DB, token: Token = None) -> User:
    if token:
        row = db.execute(text("""
            SELECT u.id, u.full_name, u.email, u.role
            FROM sessions s JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = :hash AND s.expires_at > now() AND u.is_active
              AND (u.role <> 'management' OR u.id IN (SELECT id FROM department_managers))
        """), {"hash": digest(token)}).mappings().first()
        if row:
            return User(**row)
    raise HTTPException(401, "Sign in to continue.")


SignedIn = Annotated[User, Depends(current_user)]


@router.post("/login")
def login(body: Login, response: Response, db: DB, token: Token = None) -> User:
    row = db.execute(text("""
        SELECT id, full_name, email, role, password_hash
        FROM users WHERE lower(email) = :email AND is_active
          AND (role <> 'management' OR id IN (SELECT id FROM department_managers))
    """), {"email": body.email.strip().lower()}).mappings().first()
    try:
        valid = hasher.verify(row["password_hash"] if row else dummy_hash, body.password)
    except (InvalidHashError, VerificationError):
        valid = False
    if not row or not valid or (body.role and body.role != row["role"]):
        raise HTTPException(401, "Invalid email, password or role.")

    db.execute(text("DELETE FROM sessions WHERE token_hash = :old OR expires_at <= now()"),
               {"old": digest(token or "")})
    new_token = secrets.token_urlsafe(32)
    db.execute(text("""
        INSERT INTO sessions(token_hash, user_id, expires_at)
        VALUES (:hash, :uid, now() + :seconds * interval '1 second')
    """), {"hash": digest(new_token), "uid": row["id"], "seconds": LIFETIME})
    response.set_cookie(COOKIE, new_token, max_age=LIFETIME, httponly=True,
                        secure=SECURE, samesite="lax")
    return User(**row)


@router.post("/logout", status_code=204)
def logout(response: Response, db: DB, token: Token = None):
    if token:
        db.execute(text("DELETE FROM sessions WHERE token_hash = :hash"),
                   {"hash": digest(token)})
    response.delete_cookie(COOKIE, httponly=True, secure=SECURE, samesite="lax")


@router.get("/me")
def me(user: SignedIn) -> User:
    return user


class PasswordChange(BaseModel):
    model_config = ConfigDict(extra="forbid")
    current_password: str = Field(min_length=1, max_length=512)
    new_password: str = Field(min_length=12, max_length=512)


@router.patch("/me/password", status_code=204)
def change_password(body: PasswordChange, user: SignedIn, db: DB, token: Token = None):
    password_hash = db.scalar(text("SELECT password_hash FROM users WHERE id = :uid FOR UPDATE"),
                              {"uid": user.id})
    try:
        hasher.verify(password_hash, body.current_password)
    except (InvalidHashError, VerificationError):
        raise HTTPException(403, "The current password is incorrect.") from None
    db.execute(text("UPDATE users SET password_hash = :hash WHERE id = :uid"),
               {"hash": hasher.hash(body.new_password), "uid": user.id})
    db.execute(text("DELETE FROM sessions WHERE user_id = :uid AND token_hash <> :hash"),
               {"uid": user.id, "hash": digest(token)})
