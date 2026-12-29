"""Allow CS reports outside the predefined categories."""

from alembic import op

revision = "011_other_category"
down_revision = "010_cs_categories"


def upgrade():
    op.execute("INSERT INTO categories(name) VALUES ('Other') ON CONFLICT (name) DO NOTHING")


def downgrade():
    op.execute("""
        DELETE FROM categories WHERE name = 'Other'
        AND NOT EXISTS (SELECT 1 FROM complaints WHERE category_id = categories.id)
    """)
