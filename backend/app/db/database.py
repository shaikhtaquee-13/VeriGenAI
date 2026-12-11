
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase


# ── ENVIRONMENT VARIABLES ────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


# ── DATABASE URL ─────────────────────────────────────────────────────────────
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not configured")


# ── ENGINE ───────────────────────────────────────────────────────────────────
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,   # Reconnect if connection drops
    pool_recycle=300,     # Avoid MySQL timeout issues
    echo=False
)


# ── SESSION ──────────────────────────────────────────────────────────────────
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


# ── BASE MODEL ───────────────────────────────────────────────────────────────
class Base(DeclarativeBase):
    pass


# ── DEPENDENCY ───────────────────────────────────────────────────────────────
def get_db():
    """
    FastAPI dependency for database sessions.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── INIT DB ──────────────────────────────────────────────────────────────────
def init_db():
    """
    Create all tables at startup.
    Both models must be imported so Base
    knows about them before create_all runs.
    """
    from app.models.user import User
    from app.models.query import Query

    Base.metadata.create_all(bind=engine)
