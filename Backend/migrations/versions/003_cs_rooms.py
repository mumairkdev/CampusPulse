"""Use the CS department and labs while preserving historical ticket data."""

from alembic import op

revision = "003_cs_rooms"
down_revision = "002_portal"


def upgrade():
    op.execute("""
        CREATE TABLE department_rooms (
            department varchar(100) NOT NULL,
            room varchar(100) NOT NULL,
            display_order smallint NOT NULL,
            PRIMARY KEY (department, room)
        )
    """)
    op.execute("""
        INSERT INTO department_rooms(department, room, display_order) VALUES
            ('Computer Science', 'Multimedia Lab', 1),
            ('Computer Science', 'General Lab', 2),
            ('Computer Science', 'Cyber Lab', 3),
            ('Computer Science', 'FYP Lab', 4)
    """)
    # Keep the original foreign key on old records. New tickets use department and room.
    op.execute("""
        ALTER TABLE complaints
            ALTER COLUMN location_id DROP NOT NULL,
            ADD CONSTRAINT complaints_require_room CHECK (
                location_id IS NOT NULL OR (department IS NOT NULL AND room IS NOT NULL)
            ),
            ADD CONSTRAINT complaints_department_room_fk
              FOREIGN KEY (department, room) REFERENCES department_rooms(department, room)
              NOT VALID
    """)
    op.execute("""
        CREATE VIEW cs_managers AS
        SELECT u.id FROM users u
        WHERE u.role = 'management' AND u.is_active AND EXISTS (
            SELECT 1 FROM management_scopes s
            WHERE s.manager_user_id = u.id AND s.is_active AND s.scope_name = 'CS Management'
        )
    """)


def downgrade():
    op.execute("DROP VIEW cs_managers")
    op.execute("""
        ALTER TABLE complaints
            DROP CONSTRAINT complaints_department_room_fk,
            DROP CONSTRAINT complaints_require_room,
            ALTER COLUMN location_id SET NOT NULL
    """)
    op.drop_table("department_rooms")
