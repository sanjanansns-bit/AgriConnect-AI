"""
Database connection.

- `engine`       : the connection pool to MySQL
- `SessionLocal` : creates a "session" (a conversation with the database)
- `Base`         : every table model inherits from this
- `get_db()`     : FastAPI dependency that gives each request its own session
"""
from collections.abc import Generator
from datetime import datetime

from sqlalchemy import DateTime, create_engine, func, text
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

from app.core.config import settings

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,   # checks the connection is alive before using it
    pool_recycle=3600,    # avoids "MySQL server has gone away" errors
    echo=False,           # set True to print every SQL query (useful for learning)
)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


class Base(DeclarativeBase):
    """Parent class for all database tables."""


class TimestampMixin:
    """Adds created_at and updated_at columns to a table."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection() -> tuple[bool, str]:
    """Returns (True, message) if MySQL answers, otherwise (False, error message)."""
    try:
        with engine.connect() as conn:
            version = conn.execute(text("SELECT VERSION()")).scalar()
        return True, f"Connected to MySQL {version}"
    except Exception as exc:  # noqa: BLE001 - we want to show any connection error
        return False, str(exc.__class__.__name__) + ": " + str(exc).split("\n")[0]
