"""Prepare production on Vercel. Never connect to production from preview builds."""

import json
import os
from pathlib import Path


def main():
    if os.getenv("VERCEL_ENV") != "production":
        return

    # Migrations need a direct connection. Requests use the pooled URL instead.
    os.environ["DATABASE_URL"] = os.environ["DATABASE_URL_UNPOOLED"]
    os.chdir(Path(__file__).resolve().parent)
    from alembic import command
    from alembic.config import Config

    command.upgrade(Config("alembic.ini"), "head")
    print("CampusPulse migrations complete.")

    hashes = os.getenv("CAMPUS_INITIAL_HASHES")
    if hashes:
        from seed import seed

        seed(account_hashes=json.loads(hashes))
        print("CampusPulse demo accounts ready.")


if __name__ == "__main__":
    main()
