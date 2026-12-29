"""Adopt either CampusPulse dump or initialize an empty database."""

from pathlib import Path

from alembic import op
from sqlalchemy import inspect

revision = "001_campuspulse"
down_revision = None

BASE_TABLES = {
    "users", "locations", "categories", "complaints", "management_scopes", "status_history"
}


def upgrade():
    conn = op.get_bind()
    existing = BASE_TABLES.intersection(inspect(conn).get_table_names(schema="public"))
    if existing and existing != BASE_TABLES:
        raise RuntimeError(f"Incomplete CampusPulse schema. Missing {BASE_TABLES - existing}")
    if not existing:
        # The pg_dump file includes psql-only commands and resets search_path.
        schema = Path(__file__).resolve().parents[3] / "database" / "schema.sql"
        script = "\n".join(
            line for line in schema.read_text(encoding="utf-8-sig").splitlines()
            if not line.startswith(("\\", "SET ", "SELECT pg_catalog.set_config"))
        )
        with conn.connection.driver_connection.cursor() as cursor:
            cursor.execute(script)

    op.execute("""
        CREATE TABLE location_owners (
            location_id bigint PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE,
            scope_id bigint NOT NULL REFERENCES management_scopes(id)
        )
    """)
    op.execute("""
        CREATE TABLE sessions (
            token_hash char(64) PRIMARY KEY,
            user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at timestamptz NOT NULL
        )
    """)
    op.execute("CREATE INDEX sessions_expiry ON sessions(expires_at)")
    op.execute("CREATE INDEX tickets_reporter ON complaints(reporter_id, created_at DESC)")
    op.execute("CREATE INDEX tickets_manager ON complaints(assigned_manager_id, created_at DESC)")
    op.execute("CREATE INDEX timeline ON status_history(complaint_id, id)")

    # LPAD(value, 3, '0') in the original dump truncates CP-1000 to CP-100.
    op.execute("""
        CREATE OR REPLACE FUNCTION public.set_complaint_public_number() RETURNS trigger
        LANGUAGE plpgsql AS $$
        DECLARE serial_number text;
        BEGIN
          IF NEW.public_number IS NULL OR NEW.public_number = '' THEN
            serial_number := nextval('public.complaint_number_seq')::text;
            NEW.public_number := 'CP-' || lpad(serial_number, greatest(3, length(serial_number)), '0');
          END IF;
          RETURN NEW;
        END;
        $$
    """)


def downgrade():
    raise RuntimeError("This baseline adopts existing data. Restore a backup to revert it.")
