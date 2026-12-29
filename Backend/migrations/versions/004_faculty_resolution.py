"""Allow a faculty member to finish a ticket and attach a separate photo."""

from alembic import op

revision = "004_faculty_resolution"
down_revision = "003_cs_rooms"


def set_transitions(allow_resolution):
    final_step = ""
    final_status = ""
    if allow_resolution:
        final_status = ", 'Resolved'"
        final_step = """
            OR (OLD.status = 'In Progress' AND NEW.status = 'Resolved'
                AND EXISTS (
                    SELECT 1 FROM public.users
                    WHERE id = NEW.resolved_by AND role = 'faculty' AND is_active
                ))
        """
    op.execute("ALTER TABLE complaints DROP CONSTRAINT chk_complaints_status")
    op.execute(f"""
        ALTER TABLE complaints ADD CONSTRAINT chk_complaints_status
        CHECK (status IN ('New', 'Under Review', 'In Progress'{final_status}))
    """)
    op.execute(f"""
        CREATE OR REPLACE FUNCTION public.enforce_complaint_status_transition()
        RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF NOT (
                (OLD.status = 'New' AND NEW.status = 'Under Review')
                OR (OLD.status = 'Under Review' AND NEW.status = 'In Progress')
                {final_step}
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
            ADD COLUMN resolved_by bigint REFERENCES users(id),
            ADD COLUMN resolution_image_data text,
            ADD CONSTRAINT complaints_resolution_check CHECK (
                (status = 'Resolved' AND resolved_by IS NOT NULL)
                OR (status <> 'Resolved' AND resolved_by IS NULL AND resolution_image_data IS NULL)
            )
    """)
    set_transitions(True)


def downgrade():
    # The old status constraint rejects a downgrade if resolved tickets exist.
    set_transitions(False)
    op.execute("""
        ALTER TABLE complaints
            DROP CONSTRAINT complaints_resolution_check,
            DROP COLUMN resolution_image_data,
            DROP COLUMN resolved_by
    """)
