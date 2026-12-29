from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import text

from auth import DB, SignedIn
from complaints import Identifier, access

router = APIRouter(tags=["Portal"])


@router.get("/faculty")
def faculty(user: SignedIn, db: DB):
    if user.role != "management":
        raise HTTPException(403, "Only management can assign faculty.")
    return db.execute(text("""
        SELECT u.id, u.full_name, u.email, lab.room, lab.department,
               COALESCE(workload.active_count, 0) AS active_count
        FROM users u LEFT JOIN department_rooms lab
            ON lab.default_faculty_id = u.id AND lab.department IN (
                SELECT department FROM department_managers WHERE id = :uid
            )
        LEFT JOIN (
            SELECT assigned_faculty_id, count(*) AS active_count
            FROM complaints
            WHERE (assigned_manager_id, department) IN (SELECT id, department FROM department_managers)
              AND status IN ('In Progress', 'Reopened')
            GROUP BY assigned_faculty_id
        ) workload ON workload.assigned_faculty_id = u.id
        WHERE u.role = 'faculty' AND u.is_active
        ORDER BY lab.display_order, u.full_name, u.id
    """), {"uid": user.id}).mappings().all()


@router.get("/notifications")
def notifications(user: SignedIn, db: DB):
    rows = db.execute(text(f"""
        SELECT h.id, c.id AS complaint_id, c.public_number, c.title,
               h.new_status, h.previous_status, h.changed_at, n.read_at IS NULL AS unread,
               CASE WHEN h.new_status = 'Rejected' THEN h.note END AS rejection_reason,
               h.event_kind, h.event_date,
               CASE WHEN h.event_kind = 'returned' THEN h.note END AS return_reason,
               f.full_name AS faculty_name,
               count(*) FILTER (WHERE n.read_at IS NULL) OVER () AS unread_count
        FROM notifications n JOIN status_history h ON h.id = n.event_id
        JOIN complaints c ON c.id = h.complaint_id
        LEFT JOIN users f ON f.id = h.faculty_id
        WHERE n.recipient_id = :uid AND {access(user)}
        ORDER BY n.event_id DESC LIMIT 30
    """), {"uid": user.id}).mappings().all()
    return {"unread": rows[0]["unread_count"] if rows else 0, "items": rows}


class MarkRead(BaseModel):
    through: Identifier


@router.patch("/notifications/read", status_code=204)
def mark_read(body: MarkRead, user: SignedIn, db: DB):
    db.execute(text("""
        UPDATE notifications SET read_at = now()
        WHERE recipient_id = :uid AND event_id <= :through AND read_at IS NULL
    """), {"uid": user.id, "through": body.through})


@router.get("/analytics")
def analytics(user: SignedIn, db: DB):
    if user.role != "management":
        raise HTTPException(403, "Only management can view analytics.")
    # Use one snapshot for every chart, including empty labs and calendar months.
    return db.scalar(text(f"""
        WITH tickets AS (
            SELECT c.id, c.department, lab.room, c.category_id, c.status, c.created_at, c.updated_at,
                   feedback.rating
            FROM complaints c
            LEFT JOIN department_rooms lab ON lab.room = c.room AND lab.department = c.department
            LEFT JOIN complaint_feedback feedback ON feedback.complaint_id = c.id
            WHERE {access(user)}
        ), labs AS (
            SELECT r.room AS label, count(t.id) AS value, r.display_order
            FROM department_rooms r LEFT JOIN tickets t ON t.room = r.room AND t.department = r.department
            WHERE r.department IN (SELECT department FROM department_managers WHERE id = :uid)
            GROUP BY r.department, r.room, r.display_order
            UNION ALL
            SELECT 'Not specified', count(*), 999 FROM tickets WHERE room IS NULL
            HAVING count(*) > 0
        ), categories_used AS (
            SELECT k.name AS label, count(*) AS value FROM tickets t
            JOIN categories k ON k.id = t.category_id GROUP BY k.id, k.name
        ), months AS (
            SELECT m AS month, to_char(m, 'Mon YY') AS label, count(t.id) AS value
            FROM generate_series(
                date_trunc('month', now() AT TIME ZONE 'Asia/Karachi') - interval '5 months',
                date_trunc('month', now() AT TIME ZONE 'Asia/Karachi'), interval '1 month'
            ) AS calendar(m)
            LEFT JOIN tickets t ON date_trunc('month', t.created_at AT TIME ZONE 'Asia/Karachi') = m
            GROUP BY m
        )
        SELECT json_build_object(
            'total', count(*),
            'eligible', count(*) FILTER (WHERE status NOT IN ('Rejected', 'Withdrawn')),
            'resolved', count(*) FILTER (WHERE status = 'Resolved'),
            'average_hours', round(avg(extract(epoch FROM updated_at - created_at) / 3600)
                FILTER (WHERE status = 'Resolved'), 2),
            'average_rating', round(avg(rating), 1),
            'ratings', count(rating),
            'labs', (SELECT json_agg(labs ORDER BY display_order) FROM labs),
            'categories', (SELECT json_agg(categories_used ORDER BY value DESC, label) FROM categories_used),
            'months', (SELECT json_agg(months ORDER BY month) FROM months)
        ) FROM tickets
    """), {"uid": user.id})
