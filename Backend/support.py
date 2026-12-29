"""Students can support an issue without access to the underlying complaint."""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import text

from auth import DB, SignedIn
from complaints import Identifier

router = APIRouter(tags=["Student support"])

VISIBLE = """
    (c.assigned_manager_id, c.department) IN (SELECT id, department FROM department_managers)
    AND c.reporter_id <> :uid AND c.status NOT IN ('Resolved', 'Withdrawn', 'Rejected')
"""


def require_student(user):
    if user.role != "student":
        raise HTTPException(403, "Only students can support issues.")


@router.get("/lab-issues")
def lab_issues(user: SignedIn, db: DB, room: str = "", offset: int = Query(0, ge=0, le=2**63 - 1),
               limit: int = Query(10, ge=1, le=50)):
    require_student(user)
    return db.execute(text(f"""
        SELECT c.id, c.public_number, CASE WHEN c.share_title THEN c.title END AS title,
               c.department, lab.room, k.name AS category, c.status,
               (SELECT count(*) FROM complaint_support WHERE complaint_id = c.id) AS support_count,
               EXISTS(SELECT FROM complaint_support WHERE complaint_id = c.id AND student_id = :uid)
                   AS supported
        FROM complaints c JOIN categories k ON k.id = c.category_id
        JOIN department_rooms lab ON lab.department = c.department AND lab.room = c.room
        WHERE {VISIBLE} AND (:room = '' OR lab.room = :room)
        ORDER BY c.id DESC LIMIT :limit OFFSET :offset
    """), {"uid": user.id, "room": room, "limit": limit, "offset": offset}).mappings().all()


class Support(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    supported: bool


@router.patch("/lab-issues/{id}/support")
def support_issue(id: Identifier, body: Support, user: SignedIn, db: DB):
    require_student(user)
    params = {"id": id, "uid": user.id}
    if not db.scalar(text(f"""
        SELECT c.id FROM complaints c JOIN department_rooms lab
            ON lab.department = c.department AND lab.room = c.room
        WHERE c.id = :id AND {VISIBLE} FOR UPDATE OF c
    """), params):
        raise HTTPException(404, "This issue is no longer available for support.")
    if body.supported:
        db.execute(text("""
            INSERT INTO complaint_support(complaint_id, student_id)
            VALUES (:id, :uid) ON CONFLICT DO NOTHING
        """), params)
    else:
        db.execute(text("""
            DELETE FROM complaint_support WHERE complaint_id = :id AND student_id = :uid
        """), params)
    count = db.scalar(text("SELECT count(*) FROM complaint_support WHERE complaint_id = :id"), params)
    return {"supported": body.supported, "support_count": count}
