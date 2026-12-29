"""Share issue summaries, attach photos, return fixes and track extensions."""

from alembic import op

revision = "009_complaint_updates"
down_revision = "008_student_edits"


def configure_returns(enabled):
    return_step = """
        OR (OLD.status = 'Pending Approval' AND NEW.status = 'In Progress'
            AND NEW.assigned_faculty_id IS NOT NULL
            AND NEW.assigned_faculty_id = OLD.assigned_faculty_id)
    """ if enabled else ""
    op.execute(f"""
        CREATE OR REPLACE FUNCTION public.enforce_complaint_status_transition()
        RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF NOT (
                (OLD.status = 'New' AND NEW.status = 'Under Review')
                OR (OLD.status = 'New' AND NEW.status = 'Withdrawn')
                OR (OLD.status IN ('New', 'Under Review') AND NEW.status = 'Rejected')
                {return_step}
                OR (OLD.status IN ('Under Review', 'Reopened') AND NEW.status = 'In Progress'
                    AND EXISTS (
                        SELECT 1 FROM public.users WHERE id = NEW.assigned_faculty_id
                        AND role = 'faculty' AND is_active
                    ))
                OR (OLD.status = 'In Progress' AND NEW.status = 'Awaiting Confirmation'
                    AND OLD.assigned_faculty_id IS NOT NULL
                    AND OLD.assigned_faculty_id = NEW.resolved_by)
                OR (OLD.status = 'Awaiting Confirmation'
                    AND NEW.status IN ('Pending Approval', 'Reopened'))
                OR (OLD.status = 'Pending Approval' AND NEW.status = 'Resolved')
            ) THEN
                RAISE EXCEPTION 'Invalid complaint status transition';
            END IF;
            NEW.updated_at := NOW();
            RETURN NEW;
        END;
        $$
    """)


def upgrade():
    op.execute("""
        ALTER TABLE complaints
            ADD COLUMN extra_images text[] NOT NULL DEFAULT '{}',
            ADD COLUMN share_title boolean NOT NULL DEFAULT false,
            ADD COLUMN due_date date,
            ADD CONSTRAINT report_images_limit CHECK (
                cardinality(extra_images) <= 2 AND
                (cardinality(extra_images) = 0 OR image_data IS NOT NULL)
            )
    """)
    op.execute("""
        CREATE TABLE complaint_support (
            complaint_id bigint REFERENCES complaints(id) ON DELETE CASCADE,
            student_id bigint REFERENCES users(id) ON DELETE CASCADE,
            PRIMARY KEY (complaint_id, student_id)
        )
    """)
    op.execute("""
        ALTER TABLE status_history
            ADD COLUMN event_kind text NOT NULL DEFAULT 'status'
                CHECK (event_kind IN ('status', 'returned', 'requested', 'approved', 'declined')),
            ADD COLUMN event_date date,
            ADD CONSTRAINT event_details CHECK (
                (event_kind NOT IN ('requested','approved','declined') OR event_date IS NOT NULL)
                AND (event_kind NOT IN ('requested','returned') OR nullif(trim(note), '') IS NOT NULL)
            )
    """)
    configure_returns(True)


def downgrade():
    configure_returns(False)
    op.execute("DROP TABLE complaint_support")
    op.execute("ALTER TABLE status_history DROP COLUMN event_kind, DROP COLUMN event_date")
    op.execute("ALTER TABLE complaints DROP COLUMN extra_images, DROP COLUMN share_title, DROP COLUMN due_date")
