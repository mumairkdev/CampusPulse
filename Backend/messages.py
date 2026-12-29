from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import text

from attachments import ImageData
from auth import DB, SignedIn
from complaints import Identifier

router = APIRouter(prefix="/messages", tags=["Messages"])


class Contact(BaseModel):
    id: int
    full_name: str
    email: str
    last_message: datetime | None


class SendMessage(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    body: str = Field(max_length=2000)
    image_data: ImageData | None = None

    @model_validator(mode="after")
    def require_content(self):
        if not self.body and not self.image_data:
            raise ValueError("Write a message or attach an image.")
        return self


class Message(BaseModel):
    id: int
    sender_id: int
    body: str
    created_at: datetime
    has_image: bool


PAIR = """
    ((sender_id = :uid AND recipient_id = :peer)
     OR (sender_id = :peer AND recipient_id = :uid))
"""
FIELDS = "id, sender_id, body, created_at, image_data IS NOT NULL AS has_image"


def allowed(user):
    if user.role == "faculty":
        return "u.id IN (SELECT id FROM department_managers)"
    if user.role == "management":
        return """u.role = 'faculty' AND (
            EXISTS (SELECT 1 FROM complaints WHERE assigned_manager_id = :uid
                    AND (reporter_id = u.id OR assigned_faculty_id = u.id)
                    AND department IN (SELECT department FROM department_managers WHERE id = :uid))
            OR EXISTS (SELECT 1 FROM messages WHERE sender_id = u.id AND recipient_id = :uid)
        )"""
    raise HTTPException(403, "Messaging is available to faculty and management.")


def participants(db, user, peer):
    params = {"uid": user.id, "peer": peer}
    if not db.scalar(text(f"""
        SELECT u.id FROM users u WHERE u.id = :peer AND u.is_active AND {allowed(user)}
    """), params):
        raise HTTPException(404, "Contact not found.")
    return params


@router.get("/contacts")
def contacts(db: DB, user: SignedIn) -> list[Contact]:
    return db.execute(text(f"""
        SELECT u.id, u.full_name, u.email, (
            SELECT max(created_at) FROM messages
            WHERE (sender_id = u.id AND recipient_id = :uid)
               OR (sender_id = :uid AND recipient_id = u.id)
        ) AS last_message
        FROM users u WHERE u.is_active AND {allowed(user)}
        ORDER BY last_message DESC NULLS LAST, u.full_name, u.id
    """), {"uid": user.id}).mappings().all()


@router.get("/{peer}")
def conversation(peer: Identifier, db: DB, user: SignedIn,
                 before: Annotated[int | None, Query(gt=0, le=2**63 - 1)] = None) -> list[Message]:
    params = participants(db, user, peer)
    rows = db.execute(text(f"""
        SELECT {FIELDS} FROM messages
        WHERE {PAIR} AND id < :before ORDER BY id DESC LIMIT 50
    """), {**params, "before": before or 2**63 - 1}).mappings().all()
    return rows[::-1]


@router.post("/{peer}", status_code=201)
def send(peer: Identifier, body: SendMessage, db: DB, user: SignedIn) -> Message:
    params = participants(db, user, peer)
    return db.execute(text(f"""
        INSERT INTO messages(sender_id, recipient_id, body, image_data)
        VALUES (:uid, :peer, :body, :image_data) RETURNING {FIELDS}
    """), {**params, **body.model_dump()}).mappings().one()


@router.get("/{peer}/{message_id}/image")
def image(peer: Identifier, message_id: Identifier, db: DB, user: SignedIn):
    params = participants(db, user, peer)
    data = db.scalar(text(f"""
        SELECT image_data FROM messages WHERE id = :id AND {PAIR}
    """), {**params, "id": message_id})
    if not data:
        raise HTTPException(404, "Attachment not found.")
    return {"image_data": data}
