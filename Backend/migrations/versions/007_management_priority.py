"""Leave new complaints unprioritized until the manager reviews them."""

from alembic import op

revision = "007_management_priority"
down_revision = "006_management_approval"


def upgrade():
    op.execute("""
        ALTER TABLE complaints
            ALTER COLUMN priority DROP DEFAULT,
            ALTER COLUMN priority DROP NOT NULL
    """)
    op.execute("UPDATE complaints SET priority = NULL WHERE status = 'New'")
    op.execute("""
        ALTER TABLE complaints ADD CONSTRAINT priority_at_review
        CHECK ((status = 'New') = (priority IS NULL))
    """)


def downgrade():
    op.execute("ALTER TABLE complaints DROP CONSTRAINT priority_at_review")
    op.execute("UPDATE complaints SET priority = 'Medium' WHERE priority IS NULL")
    op.execute("""
        ALTER TABLE complaints
            ALTER COLUMN priority SET DEFAULT 'Medium',
            ALTER COLUMN priority SET NOT NULL
    """)
