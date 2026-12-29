"""Allow withdrawals and management rejection before assignment."""

from alembic import op

revision = "008_student_edits"
down_revision = "007_management_priority"


def configure_workflow(enabled):
    extra_statuses = ""
    priority_rule = "(status = 'New') = (priority IS NULL)"
    extra_transitions = ""
    if enabled:
        extra_statuses = ", 'Withdrawn', 'Rejected'"
        # Rejection preserves the priority, which is still null before review.
        priority_rule = "status = 'Rejected' OR ((status IN ('New', 'Withdrawn')) = (priority IS NULL))"
        extra_transitions = """
                OR (OLD.status = 'New' AND NEW.status = 'Withdrawn')
                OR (OLD.status IN ('New', 'Under Review') AND NEW.status = 'Rejected')
        """

    op.execute(f"""
        ALTER TABLE complaints
            DROP CONSTRAINT chk_complaints_status,
            DROP CONSTRAINT priority_at_review,
            ADD CONSTRAINT chk_complaints_status CHECK (
                status IN ('New', 'Under Review', 'In Progress', 'Reopened',
                           'Awaiting Confirmation', 'Pending Approval', 'Resolved'{extra_statuses})
            ),
            ADD CONSTRAINT priority_at_review CHECK ({priority_rule})
    """)
    op.execute(f"""
        CREATE OR REPLACE FUNCTION public.enforce_complaint_status_transition()
        RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF NOT (
                (OLD.status = 'New' AND NEW.status = 'Under Review')
                {extra_transitions}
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
    configure_workflow(True)
    op.execute("""
        ALTER TABLE status_history ADD CONSTRAINT rejection_requires_reason
        CHECK (new_status <> 'Rejected' OR (note IS NOT NULL AND note ~ '[^[:space:]]'))
    """)


def downgrade():
    # The original constraint blocks downgrade if any closed reports would be lost.
    configure_workflow(False)
    op.execute("ALTER TABLE status_history DROP CONSTRAINT rejection_requires_reason")
