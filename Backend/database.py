import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def database_url():
    if not os.getenv("DATABASE_URL"):
        raise RuntimeError("Set DATABASE_URL in Backend/.env or the environment.")
    url = make_url(os.environ["DATABASE_URL"])
    if url.drivername in ("postgres", "postgresql"):
        url = url.set(drivername="postgresql+psycopg")
    if url.drivername != "postgresql+psycopg":
        raise RuntimeError("Use a PostgreSQL database with the psycopg driver.")
    return url


# Keep the number of connections per function instance small on a pooled Postgres URL.
hosted = os.getenv("VERCEL") == "1"
engine = create_engine(
    database_url(), pool_pre_ping=True, hide_parameters=True,
    connect_args={"connect_timeout": 10, "prepare_threshold": None} if hosted else {"connect_timeout": 5},
    **({"pool_size": 2, "max_overflow": 2} if hosted else {}),
)


def get_db():
    with Session(engine) as session, session.begin():
        yield session
