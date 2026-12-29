"""Require management approval between reporter confirmation and closure."""

from alembic import op

revision = "006_management_approval"
down_revision = "005_assignment_confirmation"


def configure_workflow(require_approval):
    # The faculty fix and photo stay attached throughout confirmation and approval.
    fixed = "'Awaiting Confirmation', 'Resolved'"
    confirmation = "'Resolved'"
    approval_step = ""
    if require_approval:
        fixed += ", 'Pending Approval'"
        confirmation = "'Pending Approval'"
        approval_step = "OR (OLD.status = 'Pending Approval' AND NEW.status = 'Resolved')"

    op.execute(f"""
        ALTER TABLE complaints
            DROP CONSTRAINT chk_complaints_status,
            DROP CONSTRAINT complaints_resolution_check,
            ADD CONSTRAINT chk_complaints_status CHECK (
                status IN ('New', 'Under Review', 'In Progress', 'Reopened', {fixed})
            ),
            ADD CONSTRAINT complaints_resolution_check CHECK (
                (status IN ({fixed}) AND resolved_by IS NOT NULL
                 AND assigned_faculty_id IS NOT NULL AND resolved_by = assigned_faculty_id)
                OR (status NOT IN ({fixed})
                    AND resolved_by IS NULL AND resolution_image_data IS NULL)
            )
    """)
    op.execute(f"""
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
                    AND NEW.status IN ({confirmation}, 'Reopened'))
                {approval_step}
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


def downgrade():
    # The previous status constraint prevents losing pending approvals.
    configure_workflow(False)
