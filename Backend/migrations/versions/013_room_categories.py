"""Add specialist issue categories for labs, halls, prayer and washroom facilities."""

from alembic import op

revision = "013_room_categories"
down_revision = "012_iet_department"


def upgrade():
    op.execute("""
        INSERT INTO categories(name) VALUES
            ('Prayer Facilities'), ('Washroom Supplies'), ('Locks & Privacy'),
            ('Ventilation'), ('Audio & Visual Equipment'), ('Networking Equipment')
        ON CONFLICT (name) DO NOTHING
    """)


def downgrade():
    op.execute("""
        DELETE FROM categories WHERE name IN (
            'Prayer Facilities', 'Washroom Supplies', 'Locks & Privacy',
            'Ventilation', 'Audio & Visual Equipment', 'Networking Equipment'
        ) AND NOT EXISTS (SELECT 1 FROM complaints WHERE category_id = categories.id)
    """)
