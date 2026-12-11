"""User model for authentication"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    DateTime,
    Integer,
    String,
    func,
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship,
)

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.query import Query


class User(Base):
    __tablename__ = "users"

    # ─────────────────────────────────────────────
    # PRIMARY KEY
    # ─────────────────────────────────────────────
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # ─────────────────────────────────────────────
    # AUTH FIELDS
    # ─────────────────────────────────────────────
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
    )

    password: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    # ─────────────────────────────────────────────
    # TIMESTAMPS
    # DB has both created_at and updated_at
    # ─────────────────────────────────────────────
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),  # ✅ DB-side default, not Python-side
        nullable=True,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),  # ✅ added — exists in DB
        onupdate=func.now(),
        nullable=True,
    )

    # ─────────────────────────────────────────────
    # RELATIONSHIPS
    # ─────────────────────────────────────────────
    queries: Mapped[list["Query"]] = relationship(
        "Query",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    # ─────────────────────────────────────────────
    # REPR
    # ─────────────────────────────────────────────
    def __repr__(self) -> str:
        return (
            f"<User("
            f"id={self.id}, "
            f"email={self.email}"
            f")>"
        )

    # ─────────────────────────────────────────────
    # SERIALIZER
    # ─────────────────────────────────────────────
    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "email": self.email,
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),
            "updated_at": (                 # ✅ added — was missing
                self.updated_at.isoformat()
                if self.updated_at
                else None
            ),
        }