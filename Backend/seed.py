"""Provision the fictional CampusPulse users and routing for local development."""

import os
from getpass import getpass

from argon2 import PasswordHasher
from sqlalchemy import text

from database import engine
from room_categories import ROOM_CATEGORIES

hasher = PasswordHasher()


def seed(password: str = "", *, account_hashes: dict[str, str] | None = None):
    if account_hashes is None and not 12 <= len(password) <= 512:
        raise ValueError("Choose a demo password between 12 and 512 characters.")

    def initial_hash(email):
        return hasher.hash(password) if account_hashes is None else account_hashes[email]

    with engine.begin() as conn:
        def account(name, email, role):
            values = {"email": email + "@nsu.edu.pk", "role": role, "name": name}
            row = conn.execute(text("""
                SELECT id, role, password_hash FROM users WHERE email = :email FOR UPDATE
            """), values).mappings().first()
            if row:
                if row["role"] != role:
                    raise ValueError(f"Unexpected role for {email}. Check existing users.")
                # Only provision the dummy password markers shipped in the SQL dump.
                if row["password_hash"] in {f"hashed_pass_{i}" for i in range(1, 7)}:
                    conn.execute(text("UPDATE users SET password_hash = :hash WHERE id = :id"),
                                 {"hash": initial_hash(email), "id": row["id"]})
                return row["id"]
            return conn.scalar(text("""
                INSERT INTO users(full_name, email, role, password_hash)
                VALUES (:name, :email, :role, :hash) RETURNING id
            """), {**values, "hash": initial_hash(email)})

        for category in sorted({name for choices in ROOM_CATEGORIES.values() for name in choices}):
            conn.execute(text("""
                INSERT INTO categories(name) VALUES (:name) ON CONFLICT (name) DO NOTHING
            """), {"name": category})

        for code in ("CS", "IET"):
            manager = account(f"{code} Manager", f"{code.lower()}.manager", "management")
            conn.execute(text("""
                INSERT INTO management_scopes(manager_user_id, scope_name)
                SELECT :uid, CAST(:scope AS varchar)
                WHERE NOT EXISTS (
                    SELECT 1 FROM management_scopes
                    WHERE manager_user_id = :uid AND scope_name = :scope
                )
            """), {"uid": manager, "scope": f"{code} Management"})

        account("Student User", "student", "student")
        account("Second Student", "student2", "student")
        for room, name, email in [
            ("Multimedia Lab", "Faculty User", "faculty"),
            ("General Lab", "General Lab Faculty", "faculty2"),
            ("Cyber Lab", "Cyber Lab Faculty", "faculty3"),
            ("FYP Lab", "FYP Lab Faculty", "faculty4"),
        ]:
            faculty_id = account(name, email, "faculty")
            conn.execute(text("""
                UPDATE department_rooms SET default_faculty_id = :faculty_id
                WHERE department = 'Computer Science' AND room = :room
                  AND default_faculty_id IS NULL
            """), {"faculty_id": faculty_id, "room": room})


if __name__ == "__main__":
    seed(os.getenv("DEMO_PASSWORD") or getpass("Demo password (12+ characters): "))
    print("Computer Science and IET demo accounts and categories are ready.")
