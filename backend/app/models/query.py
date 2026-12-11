
"""Query model for storing AI verification results"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Any, Literal

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Text,
    func,
    String,
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship,
)

from sqlalchemy.types import JSON

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.user import User


QueryIntent = Literal["verification", "explanation", "both"]


class Query(Base):
    """
    Stores AI verification and explanation query history.
    """

    __tablename__ = "queries"

    # PRIMARY KEY
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # USER RELATION
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey(
            "users.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    # QUERY DATA
    question: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        index=True,
    )

    answer: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # INTENT
    # Nullable to preserve compatibility with existing records.
    intent: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True,
        default=None,
    )

    # CONFIDENCE
    confidence: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.0,
    )

    # CLAIMS
    verified_claims: Mapped[list[str]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )

    weak_claims: Mapped[list[str]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )

    unverified_claims: Mapped[list[str]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )

    # SOURCES
    sources: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )

    # PERFORMANCE
    # Stored in seconds.
    response_time: Mapped[float] = mapped_column(
        Float,
        nullable=True,
        default=0.0,
    )

    # TIMESTAMPS
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # RELATIONSHIPS
    user: Mapped["User"] = relationship(
        "User",
        back_populates="queries",
        lazy="joined",
    )

    def __repr__(self) -> str:
        return (
            f"<Query("
            f"id={self.id}, "
            f"user_id={self.user_id}, "
            f"intent={self.intent}, "
            f"confidence={self.confidence}"
            f")>"
        )

    # SAFE HELPERS
    @property
    def verified_count(self) -> int:
        return len(self.verified_claims or [])

    @property
    def weak_count(self) -> int:
        return len(self.weak_claims or [])

    @property
    def unverified_count(self) -> int:
        return len(self.unverified_claims or [])

    # SERIALIZER
    def to_dict(self) -> dict[str, Any]:
        """
        Convert query model to dictionary.
        """

        return {
            "id": self.id,
            "user_id": self.user_id,
            "question": self.question,
            "answer": self.answer,
            "intent": self.intent,
            "confidence": round(float(self.confidence or 0), 2),

            # ARRAYS
            "verified_claims": self.verified_claims or [],
            "weak_claims": self.weak_claims or [],
            "unverified_claims": self.unverified_claims or [],

            # COUNTS
            "verified_claims_count": self.verified_count,
            "weak_claims_count": self.weak_count,
            "unverified_claims_count": self.unverified_count,

            # SOURCES
            "sources": self.sources or [],

            # PERFORMANCE
            "response_time": self.response_time or 0,

            # TIMESTAMPS
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),

            "updated_at": (
                self.updated_at.isoformat()
                if self.updated_at
                else None
            ),
        }
