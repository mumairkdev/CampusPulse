"""Add IET locations and map active managers to their departments."""

from alembic import op

revision = "012_iet_department"
down_revision = "011_other_category"


def upgrade():
    op.execute("""
        INSERT INTO department_rooms(department, room, display_order) VALUES
            ('IET', 'Networking Lab', 1),
            ('IET', 'Class Room -1', 2),
            ('IET', 'Class Room -2', 3),
            ('IET', 'IET Hall', 4),
            ('IET', 'Nimaz Area', 5),
            ('IET', 'Boys'' Washroom', 6),
            ('IET', 'Girls'' Washroom', 7)
    """)
    op.execute("""
        CREATE VIEW department_managers AS
        SELECT id, 'Computer Science' AS department FROM cs_managers
        UNION ALL
        SELECT u.id, 'IET' FROM users u
        WHERE u.role = 'management' AND u.is_active AND EXISTS (
            SELECT 1 FROM management_scopes s
            WHERE s.manager_user_id = u.id AND s.is_active AND s.scope_name = 'IET Management'
        )
    """)


def downgrade():
    # The room foreign key prevents removing locations with existing reports.
    op.execute("DELETE FROM department_rooms WHERE department = 'IET'")
    op.execute("DROP VIEW department_managers")
