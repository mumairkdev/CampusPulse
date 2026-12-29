"""Persist the remaining form fields and private faculty conversations."""

from alembic import op

revision = "002_portal"
down_revision = "001_campuspulse"


def upgrade():
    op.execute("""
        ALTER TABLE complaints
            ADD COLUMN department varchar(100),
            ADD COLUMN room varchar(100),
            ADD COLUMN priority varchar(10) NOT NULL DEFAULT 'Medium'
                CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
            ADD COLUMN image_data text
    """)
    op.execute("""
        CREATE TABLE messages (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            sender_id bigint NOT NULL REFERENCES users(id),
            recipient_id bigint NOT NULL REFERENCES users(id),
            body varchar(2000) NOT NULL,
            image_data text,
            created_at timestamptz NOT NULL DEFAULT now(),
            CHECK (sender_id <> recipient_id),
            CHECK (length(trim(body)) > 0 OR image_data IS NOT NULL)
        )
    """)
    op.execute("CREATE INDEX message_pair ON messages(sender_id, recipient_id, id DESC)")


def downgrade():
    op.drop_table("messages")
    for column in ("department", "room", "priority", "image_data"):
        op.drop_column("complaints", column)
