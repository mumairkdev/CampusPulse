"""Track assignments, confirmation, earlier repair attempts, notices and ratings."""

from alembic import op

revision = "005_assignment_confirmation"
down_revision = "004_faculty_resolution"


def upgrade():
    op.execute("""
        ALTER TABLE department_rooms ADD COLUMN default_faculty_id bigint REFERENCES users(id)
    """)
    op.execute("""
        ALTER TABLE complaints
            ADD COLUMN assigned_faculty_id bigint REFERENCES users(id),
            DROP CONSTRAINT chk_complaints_status,
            DROP CONSTRAINT complaints_resolution_check
    """)
    op.execute("""
        UPDATE complaints SET assigned_faculty_id = resolved_by WHERE resolved_by IS NOT NULL
    """)
    op.execute("""
        ALTER TABLE complaints
            ADD CONSTRAINT chk_complaints_status CHECK (
                status IN ('New', 'Under Review', 'In Progress', 'Awaiting Confirmation',
                           'Reopened', 'Resolved')
            ),
            ADD CONSTRAINT complaints_resolution_check CHECK (
                (status IN ('Awaiting Confirmation', 'Resolved') AND resolved_by IS NOT NULL
                 AND assigned_faculty_id IS NOT NULL AND resolved_by = assigned_faculty_id)
                OR (status NOT IN ('Awaiting Confirmation', 'Resolved')
                    AND resolved_by IS NULL AND resolution_image_data IS NULL)
            )
    """)
    op.execute("CREATE INDEX tickets_faculty ON complaints(assigned_faculty_id, created_at DESC)")
    op.execute("""
        ALTER TABLE status_history
            ADD COLUMN faculty_id bigint REFERENCES users(id),
            ADD COLUMN note varchar(1000),
            ADD COLUMN prior_photo text
    """)
    op.execute("""
        CREATE TABLE complaint_feedback (
            complaint_id bigint PRIMARY KEY REFERENCES complaints(id) ON DELETE CASCADE,
            rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
            comment varchar(1000),
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE notifications (
            event_id bigint REFERENCES status_history(id) ON DELETE CASCADE,
            recipient_id bigint REFERENCES users(id) ON DELETE CASCADE,
            read_at timestamptz,
            PRIMARY KEY (recipient_id, event_id)
        )
    """)
    # Keep prior activity available without generating a backlog of unread alerts.
    op.execute("""
        INSERT INTO notifications(event_id, recipient_id, read_at)
        SELECT h.id, recipient, now()
        FROM status_history h JOIN complaints c ON c.id = h.complaint_id
        CROSS JOIN LATERAL unnest(ARRAY[c.reporter_id, c.assigned_manager_id,
                                       c.assigned_faculty_id]) AS recipients(recipient)
        WHERE recipient IS NOT NULL AND recipient IS DISTINCT FROM h.changed_by
        ON CONFLICT DO NOTHING
    """)
    op.execute("""
        CREATE OR REPLACE FUNCTION public.enforce_complaint_status_transition()
        RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF NOT (
                (OLD.status = 'New' AND NEW.status = 'Under Review')
                OR (OLD.status IN ('Under Review', 'Reopened') AND NEW.status = 'In Progress'
                    AND EXISTS (
                        SELECT 1 FROM public.users WHERE id = NEW.assigned_faculty_id
                        AND role = 'faculty' AND is_active
                    ))
                OR (OLD.status = 'In Progress' AND NEW.status = 'Awaiting Confirmation'
                    AND OLD.assigned_faculty_id IS NOT NULL
                    AND OLD.assigned_faculty_id = NEW.resolved_by)
                OR (OLD.status = 'Awaiting Confirmation'
                    AND NEW.status IN ('Resolved', 'Reopened'))
            ) THEN
                RAISE EXCEPTION 'Invalid complaint status transition';
            END IF;
            NEW.updated_at := NOW();
            RETURN NEW;
        END;
        $$
    """)


def downgrade():
    raise RuntimeError("Restore a backup to retain assignments, feedback and repair history.")
