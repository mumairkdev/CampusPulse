from datetime import date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator

from sqlalchemy import text

from attachments import ImageData
from auth import DB, SignedIn, User
from room_categories import ROOM_CATEGORIES

router = APIRouter(tags=["Complaints"])
Status = Literal[
    "New", "Under Review", "In Progress", "Awaiting Confirmation",
    "Pending Approval", "Reopened", "Resolved", "Withdrawn", "Rejected",
]
Priority = Literal["Low", "Medium", "High", "Urgent"]
Department = Literal["Computer Science", "IET"]
Identifier = Annotated[int, Field(gt=0, le=2**63 - 1)]


class Option(BaseModel):
    id: int
    name: str


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    department: Department
    room: str = Field(min_length=1, max_length=100)
    category_id: Identifier
    title: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=10)
    image_data: ImageData | None = None
    extra_images: list[ImageData] = Field(default_factory=list, max_length=2)
    share_title: bool = False

    @model_validator(mode="after")
    def check_images(self):
        if self.extra_images and not self.image_data:
            raise ValueError("Include the first photo with any additional photos.")
        return self


class StudentEdit(Submission):
    expected_event_id: Identifier | None = None


class StatusChange(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    status: Status
    priority: Priority | None = None
    assigned_faculty_id: Identifier | None = None
    expected_event_id: Identifier | None = None
    note: str | None = Field(default=None, max_length=1000)
    resolution_image_data: ImageData | None = None
    due_date: date | None = None


class PriorityChange(BaseModel):
    model_config = ConfigDict(extra="forbid")
    priority: Priority


class Feedback(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    rating: int = Field(strict=True, ge=1, le=5)
    comment: str | None = Field(default=None, max_length=1000)


class Ticket(BaseModel):
    id: int
    public_number: str
    title: str
    description: str
    category_id: int
    category: str
    reporter_id: int | None
    reporter_name: str
    reporter_role: str
    department: str
    room: str | None
    priority: Priority | None
    assigned_manager_id: int
    manager_name: str
    assigned_faculty_id: int | None
    faculty_name: str | None
    status: Status
    created_at: datetime
    updated_at: datetime
    due_date: date | None
    support_count: int
    extension_pending: bool


class Event(BaseModel):
    id: int
    event_kind: str
    event_date: date | None
    previous_status: str | None
    new_status: str
    changed_by: int | None
    changed_at: datetime
    faculty_name: str | None
    note: str | None
    has_photo: bool


class Detail(Ticket):
    history: list[Event]
    image_data: str | None
    extra_images: list[str]
    share_title: bool
    resolution_image_data: str | None
    resolved_by_name: str | None
    feedback: Feedback | None


class Counts(BaseModel):
    total: int
    new: int
    under_review: int
    in_progress: int
    awaiting_confirmation: int
    pending_approval: int
    reopened: int
    resolved: int
    withdrawn: int
    rejected: int


TICKETS = """
    SELECT c.id, c.public_number, c.title, c.description, c.priority, c.department,
           c.due_date,
           (SELECT count(*) FROM complaint_support WHERE complaint_id = c.id) AS support_count,
           coalesce((SELECT h.event_kind = 'requested' FROM status_history h
                     WHERE h.complaint_id = c.id ORDER BY h.id DESC LIMIT 1), false) AS extension_pending,
           lab.room, c.category_id, c.assigned_manager_id,
           c.assigned_faculty_id, f.full_name AS faculty_name,
           c.status, c.created_at, c.updated_at, k.name AS category,
           CASE WHEN :faculty AND r.role = 'student' THEN NULL ELSE r.id END AS reporter_id,
           CASE WHEN :faculty AND r.role = 'student' THEN 'Student' ELSE r.full_name END AS reporter_name,
           r.role AS reporter_role, a.full_name AS manager_name
    FROM complaints c
    LEFT JOIN department_rooms lab ON lab.department = c.department AND lab.room = c.room
    JOIN categories k ON k.id = c.category_id
    JOIN users r ON r.id = c.reporter_id
    JOIN users a ON a.id = c.assigned_manager_id
    LEFT JOIN users f ON f.id = c.assigned_faculty_id
"""


def access(user: User) -> str:
    visibility = "c.reporter_id = :uid"
    if user.role == "management":
        visibility = "c.assigned_manager_id = :uid"
    elif user.role == "faculty":
        visibility = "(c.reporter_id = :uid OR c.assigned_faculty_id = :uid)"
    return f"""{visibility} AND (c.assigned_manager_id, c.department)
               IN (SELECT id, department FROM department_managers)"""


@router.get("/departments")
def departments(db: DB) -> dict[str, list[str]]:
    return dict(db.execute(text("""
        SELECT department, array_agg(room ORDER BY display_order)
        FROM department_rooms GROUP BY department ORDER BY department
    """)).all())


@router.get("/rooms")
def rooms(db: DB, department: Department = "Computer Science") -> list[str]:
    return db.scalars(text("""
        SELECT room FROM department_rooms
        WHERE department = :department ORDER BY display_order
    """), {"department": department}).all()


@router.get("/categories")
def categories(db: DB) -> list[Option]:
    return db.execute(text("SELECT id, name FROM categories ORDER BY id")).mappings().all()


class RoomCategory(Option):
    example: str


@router.get("/room-categories")
def room_categories(db: DB) -> dict[str, dict[str, list[RoomCategory]]]:
    ids = {row.name: row.id for row in categories(db)}
    return {
        department: {
            room: [
                RoomCategory(id=ids[name], name=name, example=example)
                for name, example in ROOM_CATEGORIES.get((department, room), {}).items()
                if name in ids
            ]
            for room in locations
        }
        for department, locations in departments(db).items()
    }


def record_event(db, ticket_id, actor, previous, status, note=None, *, kind="status", event_date=None):
    db.execute(text("""
        WITH event AS (
            INSERT INTO status_history(complaint_id, changed_by, previous_status, new_status,
                                       faculty_id, note, event_kind, event_date)
            SELECT id, :actor, :previous, :status, assigned_faculty_id, :note, :kind, :event_date
            FROM complaints WHERE id = :ticket
            RETURNING id, complaint_id
        )
        INSERT INTO notifications(event_id, recipient_id)
        SELECT e.id, recipient FROM event e JOIN complaints c ON c.id = e.complaint_id
        CROSS JOIN LATERAL unnest(ARRAY[c.reporter_id, c.assigned_manager_id,
                                       c.assigned_faculty_id]) AS recipients(recipient)
        WHERE recipient <> :actor
          AND (recipient <> c.reporter_id OR :kind IN ('status', 'returned'))
        ON CONFLICT DO NOTHING
    """), {"ticket": ticket_id, "actor": actor, "previous": previous, "status": status,
           "note": note, "kind": kind, "event_date": event_date})


def detail(db, user, ticket_id):
    params = {"id": ticket_id, "uid": user.id, "faculty": user.role == "faculty"}
    ticket = db.execute(text(f"""
        {TICKETS} WHERE c.id = :id AND {access(user)} FOR SHARE OF c
    """), params).mappings().first()
    if not ticket:
        raise HTTPException(404, "Complaint not found.")
    history = db.execute(text("""
        SELECT h.id, previous_status, new_status, changed_at, event_kind, event_date,
               CASE WHEN event_kind = 'requested' AND :reporter THEN NULL ELSE note END AS note,
               f.full_name AS faculty_name, prior_photo IS NOT NULL AS has_photo,
               CASE WHEN :faculty AND new_status IN ('New', 'Pending Approval', 'Resolved', 'Reopened')
                         AND changed_by <> :uid
                    THEN NULL ELSE changed_by END AS changed_by
        FROM status_history h LEFT JOIN users f ON f.id = h.faculty_id
        WHERE complaint_id = :id ORDER BY h.id
    """), {**params, "reporter": user.id == ticket["reporter_id"]}).mappings().all()
    attachments = db.execute(text("""
        SELECT c.image_data, c.extra_images, c.share_title, c.resolution_image_data,
               u.full_name AS resolved_by_name
        FROM complaints c LEFT JOIN users u ON u.id = c.resolved_by
        WHERE c.id = :id
    """), params).mappings().one()
    feedback = db.execute(text("""
        SELECT rating, comment FROM complaint_feedback WHERE complaint_id = :id
    """), params).mappings().first()
    return Detail(**ticket, history=history, feedback=feedback, **attachments)


def validate_submission(db, body: Submission):
    if not db.scalar(text("""
        SELECT 1 FROM department_rooms WHERE department = :department AND room = :room
        FOR KEY SHARE
    """), {"department": body.department, "room": body.room}):
        raise HTTPException(422, "Select a room or area in the chosen department.")
    name = db.scalar(text("SELECT name FROM categories WHERE id = :id FOR SHARE"),
                     {"id": body.category_id})
    if name not in ROOM_CATEGORIES.get((body.department, body.room), {}):
        raise HTTPException(422, "Choose an issue category available for this room or area.")


def department_manager(db, department):
    manager = db.scalar(text("""
        SELECT id FROM department_managers WHERE department = :department ORDER BY id LIMIT 1
    """), {"department": department})
    if manager is None:
        raise HTTPException(503, f"No {department} manager is currently available.")
    return manager


@router.post("/complaints", status_code=201)
def submit(body: Submission, user: SignedIn, db: DB) -> Detail:
    if user.role == "management":
        raise HTTPException(403, "Only students and faculty can submit complaints.")
    validate_submission(db, body)
    manager = department_manager(db, body.department)
    ticket_id = db.scalar(text("""
        INSERT INTO complaints(reporter_id, assigned_manager_id, category_id,
                               title, description, department, room, image_data, extra_images, share_title)
        VALUES (:reporter, :manager, :category_id, :title, :description,
                :department, :room, :image_data, CAST(:extra_images AS text[]), :share_title)
        RETURNING id
    """), {**body.model_dump(), "reporter": user.id, "manager": manager})
    record_event(db, ticket_id, user.id, None, "New")
    return detail(db, user, ticket_id)


@router.get("/complaints")
def list_complaints(user: SignedIn, db: DB, status: Status | None = None,
                    mine: bool = False,
                    room: str | None = None, category_id: Identifier | None = None,
                    q: Annotated[str | None, Query(max_length=150)] = None,
                    limit: Annotated[int, Query(ge=1, le=200)] = 50,
                    offset: Annotated[int, Query(ge=0, le=2**63 - 1)] = 0) -> list[Ticket]:
    clauses = [access(user)]
    params = {"uid": user.id, "limit": limit, "offset": offset, "faculty": user.role == "faculty"}
    if mine:
        clauses.append("c.reporter_id = :uid")
    for field, value in (("status", status), ("room", room),
                         ("category_id", category_id)):
        if value is not None:
            clauses.append(f"c.{field} = :{field}")
            params[field] = value
    if q and q.strip():
        clauses.append("""strpos(lower(concat_ws(' ', c.public_number, c.title,
                        k.name, CASE WHEN NOT :faculty OR r.role <> 'student' THEN r.full_name END,
                        lab.room, c.department)), lower(:q)) > 0""")
        params["q"] = q.strip()
    # Bring newly confirmed tickets back to the top of the manager's queue.
    approval_order = ""
    if user.role == "management":
        approval_order = "CASE WHEN c.status = 'Pending Approval' THEN c.updated_at END DESC NULLS LAST,"
    return db.execute(text(f"""
        {TICKETS} WHERE {" AND ".join(clauses)}
        ORDER BY {approval_order} c.created_at DESC, c.id DESC LIMIT :limit OFFSET :offset
    """), params).mappings().all()


@router.get("/complaints/stats")
def stats(user: SignedIn, db: DB) -> Counts:
    return db.execute(text(f"""
        SELECT count(*) AS total,
               count(*) FILTER (WHERE status = 'New') AS new,
               count(*) FILTER (WHERE status = 'Under Review') AS under_review,
               count(*) FILTER (WHERE status = 'In Progress') AS in_progress,
               count(*) FILTER (WHERE status = 'Awaiting Confirmation') AS awaiting_confirmation,
               count(*) FILTER (WHERE status = 'Pending Approval') AS pending_approval,
               count(*) FILTER (WHERE status = 'Reopened') AS reopened,
               count(*) FILTER (WHERE status = 'Resolved') AS resolved,
               count(*) FILTER (WHERE status = 'Withdrawn') AS withdrawn,
               count(*) FILTER (WHERE status = 'Rejected') AS rejected
        FROM complaints c WHERE {access(user)}
    """), {"uid": user.id}).mappings().one()


@router.get("/complaints/activity")
def activity(user: SignedIn, db: DB):
    return db.execute(text(f"""
        SELECT h.id, c.public_number, c.title, h.previous_status, h.new_status, h.changed_at
        FROM complaints c JOIN status_history h ON h.complaint_id = c.id
        WHERE {access(user)}
        ORDER BY h.id DESC LIMIT 10
    """), {"uid": user.id}).mappings().all()


@router.get("/complaints/{id}")
def get_complaint(id: Identifier, user: SignedIn, db: DB) -> Detail:
    return detail(db, user, id)


@router.patch("/complaints/{id}/priority")
def change_priority(id: Identifier, body: PriorityChange, user: SignedIn, db: DB) -> Detail:
    if user.role != "management":
        raise HTTPException(403, "Only the assigned manager can change priority.")
    params = {"id": id, "uid": user.id, "priority": body.priority}
    status = db.scalar(text(f"""
        SELECT c.status FROM complaints c WHERE c.id = :id AND {access(user)} FOR UPDATE OF c
    """), params)
    if status is None:
        raise HTTPException(404, "Complaint not found.")
    if status not in ("Under Review", "In Progress", "Reopened"):
        raise HTTPException(409, "Priority can only be changed during review or active work.")
    db.execute(text("""
        UPDATE complaints SET priority = :priority, updated_at = now() WHERE id = :id
    """), params)
    return detail(db, user, id)


def lock_ticket(db, user, ticket_id, expected_event_id):
    params = {"id": ticket_id, "uid": user.id}
    ticket = db.execute(text(f"""
        SELECT c.status, c.assigned_faculty_id, c.reporter_id, c.due_date,
               c.department, c.assigned_manager_id
        FROM complaints c WHERE c.id = :id AND {access(user)} FOR UPDATE OF c
    """), params).mappings().first()
    if not ticket:
        raise HTTPException(404, "Complaint not found.")
    latest = db.scalar(text("SELECT max(id) FROM status_history WHERE complaint_id = :id"), params)
    if expected_event_id is not None and latest != expected_event_id:
        raise HTTPException(409, "Someone else updated this complaint. Review its latest status.")
    return ticket, latest


def require_new_student_report(ticket, user):
    if user.role != "student" or ticket["reporter_id"] != user.id:
        raise HTTPException(403, "Only the student who submitted this complaint can edit or withdraw it.")
    if ticket["status"] != "New":
        raise HTTPException(409, "You can only edit or withdraw a new complaint.")


@router.patch("/complaints/{id}")
def edit_complaint(id: Identifier, body: StudentEdit, user: SignedIn, db: DB) -> Detail:
    ticket, _ = lock_ticket(db, user, id, body.expected_event_id)
    require_new_student_report(ticket, user)
    validate_submission(db, body)
    manager = ticket["assigned_manager_id"]
    if ticket["department"] != body.department:
        manager = department_manager(db, body.department)
    db.execute(text("""
        UPDATE complaints SET title = :title, description = :description,
               department = :department, assigned_manager_id = :manager,
               category_id = :category_id, room = :room, updated_at = now(),
               image_data = CASE WHEN :replace_photo THEN :image_data ELSE image_data END,
               extra_images = CASE WHEN :replace_photo THEN CAST(:extra_images AS text[]) ELSE extra_images END,
               share_title = CASE WHEN :set_share THEN :share_title ELSE share_title END
        WHERE id = :id
    """), {**body.model_dump(), "id": id, "manager": manager,
           "replace_photo": "image_data" in body.model_fields_set,
           "set_share": "share_title" in body.model_fields_set})
    record_event(db, id, user.id, "New", "New")
    return detail(db, user, id)


def campus_today(db):
    return db.scalar(text("SELECT (now() AT TIME ZONE 'Asia/Karachi')::date"))


def archive_fix(db, ticket_id):
    # Confirmation adds another event after the actual repair.
    db.execute(text("""
        UPDATE status_history SET prior_photo = (
            SELECT resolution_image_data FROM complaints WHERE id = :id
        ) WHERE id = (
            SELECT max(id) FROM status_history
            WHERE complaint_id = :id AND new_status = 'Awaiting Confirmation'
        )
    """), {"id": ticket_id})


class ReturnFix(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    expected_event_id: Identifier
    note: str = Field(min_length=1, max_length=1000)


@router.patch("/complaints/{id}/return")
def return_fix(id: Identifier, body: ReturnFix, user: SignedIn, db: DB) -> Detail:
    if user.role != "management":
        raise HTTPException(403, "Only the assigned manager can return a fix.")
    ticket, _ = lock_ticket(db, user, id, body.expected_event_id)
    if ticket["status"] != "Pending Approval" or not ticket["assigned_faculty_id"]:
        raise HTTPException(409, "Only a fix pending final approval can be returned.")
    archive_fix(db, id)
    db.execute(text("""
        UPDATE complaints SET status = 'In Progress', resolved_by = NULL,
               resolution_image_data = NULL WHERE id = :id
    """), {"id": id})
    record_event(db, id, user.id, "Pending Approval", "In Progress", body.note, kind="returned")
    return detail(db, user, id)


class ExtensionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    expected_event_id: Identifier
    requested_date: date
    reason: str = Field(min_length=1, max_length=1000)


class ExtensionDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_event_id: Identifier
    approve: bool = Field(strict=True)


@router.post("/complaints/{id}/extension", status_code=201)
def request_extension(id: Identifier, body: ExtensionRequest, user: SignedIn, db: DB) -> Detail:
    ticket, latest = lock_ticket(db, user, id, body.expected_event_id)
    if user.role != "faculty" or user.id != ticket["assigned_faculty_id"]:
        raise HTTPException(403, "Only the assigned faculty member can request more time.")
    if ticket["status"] != "In Progress":
        raise HTTPException(409, "Work must be in progress to request more time.")
    if db.scalar(text("SELECT event_kind FROM status_history WHERE id = :id"), {"id": latest}) == "requested":
        raise HTTPException(409, "An extension request is already pending.")
    if body.requested_date <= campus_today(db) or (ticket["due_date"] and body.requested_date <= ticket["due_date"]):
        raise HTTPException(422, "Choose a future date later than the current deadline.")
    record_event(db, id, user.id, "In Progress", "In Progress", body.reason,
                 kind="requested", event_date=body.requested_date)
    return detail(db, user, id)


@router.patch("/complaints/{id}/extension")
def decide_extension(id: Identifier, body: ExtensionDecision, user: SignedIn, db: DB) -> Detail:
    if user.role != "management":
        raise HTTPException(403, "Only the assigned manager can decide extension requests.")
    ticket, latest = lock_ticket(db, user, id, body.expected_event_id)
    requested = db.scalar(text("""
        SELECT event_date FROM status_history WHERE id = :id AND event_kind = 'requested'
    """), {"id": latest})
    if ticket["status"] != "In Progress" or not requested:
        raise HTTPException(409, "There is no pending extension request.")
    if body.approve and requested < campus_today(db):
        raise HTTPException(409, "The requested date has passed. Decline this request to allow a new one.")
    db.execute(text("""
        UPDATE complaints SET due_date = :due, updated_at = now() WHERE id = :id
    """), {"id": id, "due": requested if body.approve else ticket["due_date"]})
    record_event(db, id, user.id, "In Progress", "In Progress",
                 kind="approved" if body.approve else "declined", event_date=requested)
    return detail(db, user, id)


@router.patch("/complaints/{id}/status")
def change_status(id: Identifier, body: StatusChange, user: SignedIn, db: DB) -> Detail:
    params = {"id": id, "uid": user.id}
    ticket, _ = lock_ticket(db, user, id, body.expected_event_id)
    previous = ticket["status"]
    target = body.status
    assignee = ticket["assigned_faculty_id"]

    if target != "Under Review" and body.priority is not None:
        raise HTTPException(422, "Priority can only be included when starting review.")
    if target != "In Progress" and body.assigned_faculty_id is not None:
        raise HTTPException(422, "Select a faculty member when assigning work.")
    if body.due_date is not None and target != "In Progress":
        raise HTTPException(422, "A deadline can only be included with an assignment.")
    if target != "Awaiting Confirmation" and body.resolution_image_data is not None:
        raise HTTPException(422, "Attach a photo only when submitting a fix.")
    if target not in ("Awaiting Confirmation", "Reopened", "Rejected") and body.note:
        raise HTTPException(422, "Include a comment only when submitting a fix, reopening or rejecting a complaint.")

    if target == "Withdrawn":
        require_new_student_report(ticket, user)
        db.execute(text("UPDATE complaints SET status = 'Withdrawn' WHERE id = :id"), params)
    elif target == "Rejected":
        if user.role != "management":
            raise HTTPException(403, "Only the assigned manager can reject a complaint.")
        if previous not in ("New", "Under Review"):
            raise HTTPException(409, "Only new complaints and complaints under review can be rejected.")
        if not body.note:
            raise HTTPException(422, "Enter a reason for rejecting this complaint.")
        db.execute(text("UPDATE complaints SET status = 'Rejected' WHERE id = :id"), params)
    elif target in ("Under Review", "In Progress"):
        if user.role != "management":
            raise HTTPException(403, "Only the assigned manager can review or assign work.")
        if target == "Under Review":
            if previous != "New":
                raise HTTPException(409, "Only a new ticket can be moved to review.")
            if body.priority is None:
                raise HTTPException(422, "Choose a priority before starting review.")
            db.execute(text("""
                UPDATE complaints SET priority = :priority, status = 'Under Review' WHERE id = :id
            """), {**params, "priority": body.priority})
        else:
            if previous not in ("Under Review", "In Progress", "Reopened"):
                raise HTTPException(409, "This ticket is not ready for assignment.")
            faculty = body.assigned_faculty_id
            if not faculty or faculty == ticket["reporter_id"] or not db.scalar(text("""
                SELECT id FROM users WHERE id = :faculty AND role = 'faculty' AND is_active
                FOR SHARE
            """), {"faculty": faculty}):
                raise HTTPException(422, "Select an active faculty member other than the reporter.")
            params["faculty"] = faculty
            if body.due_date and body.due_date < campus_today(db):
                raise HTTPException(422, "Choose today or a later date for the deadline.")
            params["due"] = body.due_date or ticket["due_date"]
            if previous == "In Progress":
                if faculty == assignee:
                    raise HTTPException(409, "This faculty member is already assigned.")
                db.execute(text("""
                    UPDATE complaints SET assigned_faculty_id = :faculty, due_date = :due, updated_at = now()
                    WHERE id = :id
                """), params)
            else:
                db.execute(text("""
                    UPDATE complaints SET assigned_faculty_id = :faculty, due_date = :due, status = 'In Progress'
                    WHERE id = :id
                """), params)
    elif target == "Awaiting Confirmation":
        if user.role != "faculty" or assignee != user.id or ticket["reporter_id"] == user.id:
            raise HTTPException(403, "Only the assigned faculty member can submit a fix.")
        if previous != "In Progress":
            raise HTTPException(409, "Work must be in progress before submitting a fix.")
        db.execute(text("""
            UPDATE complaints SET status = 'Awaiting Confirmation',
                resolved_by = :uid, resolution_image_data = :photo WHERE id = :id
        """), {**params, "photo": body.resolution_image_data})
    elif target in ("Pending Approval", "Reopened"):
        if ticket["reporter_id"] != user.id:
            raise HTTPException(403, "Only the reporter can confirm or reopen this issue.")
        if previous != "Awaiting Confirmation":
            raise HTTPException(409, "This issue is not awaiting confirmation.")
        if target == "Pending Approval":
            db.execute(text("UPDATE complaints SET status = 'Pending Approval' WHERE id = :id"), params)
        else:
            archive_fix(db, id)
            db.execute(text("""
                UPDATE complaints SET status = 'Reopened', resolved_by = NULL,
                       resolution_image_data = NULL WHERE id = :id
            """), params)
    elif target == "Resolved":
        if user.role != "management":
            raise HTTPException(403, "Only the assigned manager can approve and close a complaint.")
        if previous != "Pending Approval":
            raise HTTPException(409, "The reporter must confirm the fix before approval.")
        db.execute(text("UPDATE complaints SET status = 'Resolved' WHERE id = :id"), params)
    else:
        raise HTTPException(409, "Cannot return a complaint to New.")

    record_event(db, id, user.id, previous, target, body.note or None, event_date=params.get("due"))
    return detail(db, user, id)


@router.get("/complaints/{id}/history/{event_id}/photo")
def earlier_photo(id: Identifier, event_id: Identifier, user: SignedIn, db: DB):
    image = db.scalar(text(f"""
        SELECT h.prior_photo FROM complaints c JOIN status_history h ON h.complaint_id = c.id
        WHERE c.id = :id AND h.id = :event AND {access(user)}
    """), {"uid": user.id, "event": event_id, "id": id})
    if not image:
        raise HTTPException(404, "Photo not found.")
    return {"image_data": image}


@router.post("/complaints/{id}/feedback", status_code=201)
def rate(id: Identifier, body: Feedback, user: SignedIn, db: DB) -> Feedback:
    params = {"id": id, "uid": user.id}
    status = db.scalar(text(f"""
        SELECT c.status FROM complaints c
        WHERE c.id = :id AND c.reporter_id = :uid AND {access(user)}
    """), params)
    if not status:
        raise HTTPException(404, "Complaint not found.")
    if status != "Resolved":
        raise HTTPException(409, "You can rate the fix after management approves it.")
    saved = db.execute(text("""
        INSERT INTO complaint_feedback(complaint_id, rating, comment)
        VALUES (:id, :rating, :comment) ON CONFLICT DO NOTHING RETURNING rating, comment
    """), {**params, **body.model_dump()}).mappings().first()
    if not saved:
        raise HTTPException(409, "Feedback was already submitted.")
    return Feedback(**saved)
