"""Expand CS issue categories while retaining existing ticket references."""

from alembic import op

revision = "010_cs_categories"
down_revision = "009_complaint_updates"


def upgrade():
    op.execute("UPDATE categories SET name = 'Classroom Equipment' WHERE name = 'Projector'")
    op.execute("""
        INSERT INTO categories (name) VALUES
            ('Classroom Equipment'), ('Plumbing'), ('Cleaning'), ('Electrical'),
            ('Furniture'), ('Air Conditioning'), ('IT & Computer Labs'),
            ('Infrastructure'), ('Safety & Security')
        ON CONFLICT (name) DO NOTHING
    """)


def downgrade():
    # Keep categories referenced by reports submitted since the upgrade.
    op.execute("""
        DELETE FROM categories
        WHERE name IN ('Electrical', 'Furniture', 'Air Conditioning', 'IT & Computer Labs',
                       'Infrastructure', 'Safety & Security')
          AND NOT EXISTS (SELECT 1 FROM complaints WHERE category_id = categories.id)
    """)
    op.execute("UPDATE categories SET name = 'Projector' WHERE name = 'Classroom Equipment'")
