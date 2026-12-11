
"""History API routes."""

from __future__ import annotations

import logging

from typing import Any, Dict, List, Literal, Optional

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.query import Query as QueryModel


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/history",
    tags=["history"],
)


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def safe_list(value) -> list:
    """Safely retrieve JSON arrays from the database."""

    if isinstance(value, list):
        return value

    return []


def serialize_query(query: QueryModel) -> Dict[str, Any]:
    """Convert a database query record into a history response."""

    verified_claims = safe_list(query.verified_claims)
    weak_claims = safe_list(query.weak_claims)
    unverified_claims = safe_list(query.unverified_claims)
    sources = safe_list(query.sources)

    return {
        "id": query.id,
        "question": query.question,
        "answer": query.answer,

        # Older records may have NULL intent.
        "intent": getattr(query, "intent", None),

        "confidence": round(
            float(query.confidence or 0),
            1,
        ),

        "verified_claims": verified_claims,
        "weak_claims": weak_claims,
        "unverified_claims": unverified_claims,
        "sources": sources,

        "verified_count": len(verified_claims),
        "weak_count": len(weak_claims),
        "unverified_count": len(unverified_claims),

        # Stored in seconds by the /ask endpoint.
        "response_time": query.response_time,

        "created_at": (
            query.created_at.isoformat()
            if query.created_at
            else None
        ),

        "updated_at": (
            query.updated_at.isoformat()
            if query.updated_at
            else None
        ),
    }


# ─────────────────────────────────────────────
# SAVE QUERY SCHEMA
# ─────────────────────────────────────────────

class ClaimItem(BaseModel):
    text: str
    status: str


class SourceItem(BaseModel):
    title: str
    relevance: float


class SaveQueryRequest(BaseModel):
    question: str
    answer: str
    confidence: float
    reason: str

    intent: Optional[
        Literal["verification", "explanation", "both"]
    ] = None

    claims: List[ClaimItem] = Field(default_factory=list)
    sources: List[SourceItem] = Field(default_factory=list)
    created_at: Optional[str] = None


# ─────────────────────────────────────────────
# POST — SAVE QUERY
# ─────────────────────────────────────────────

@router.post("")
async def save_query(
    payload: SaveQueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:
        verified_claims = [
            claim.text
            for claim in payload.claims
            if claim.status == "verified"
        ]

        weak_claims = [
            claim.text
            for claim in payload.claims
            if claim.status == "weak"
        ]

        unverified_claims = [
            claim.text
            for claim in payload.claims
            if claim.status == "unverified"
        ]

        sources = [
            {
                "title": source.title,
                "relevance": source.relevance,
            }
            for source in payload.sources
        ]

        new_query = QueryModel(
            user_id=current_user.id,
            question=payload.question,
            answer=payload.answer,
            intent=payload.intent,
            confidence=payload.confidence,
            verified_claims=verified_claims,
            weak_claims=weak_claims,
            unverified_claims=unverified_claims,
            sources=sources,
        )

        db.add(new_query)
        db.commit()
        db.refresh(new_query)

        logger.info(
            "Saved query id=%s for user_id=%s",
            new_query.id,
            current_user.id,
        )

        return {
            "status": "success",
            "id": new_query.id,
            "message": "Query saved successfully",
        }

    except HTTPException:
        raise

    except Exception as exc:
        db.rollback()

        logger.exception(
            "Save query failed for user_id=%s",
            current_user.id,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to save query",
        ) from exc


# ─────────────────────────────────────────────
# GET — HISTORY
# ─────────────────────────────────────────────

@router.get("")
async def get_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: str = Query(
        "created_at",
        pattern="^(created_at|confidence)$",
    ),
    order: str = Query(
        "desc",
        pattern="^(asc|desc)$",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:
        query = (
            db.query(QueryModel)
            .filter(
                QueryModel.user_id == current_user.id
            )
        )

        # SEARCH
        if search:
            query = query.filter(
                QueryModel.question.ilike(
                    f"%{search}%"
                )
            )

        # SORTING
        sort_column = (
            QueryModel.confidence
            if sort_by == "confidence"
            else QueryModel.created_at
        )

        if order == "asc":
            query = query.order_by(
                sort_column.asc()
            )
        else:
            query = query.order_by(
                desc(sort_column)
            )

        # TOTAL
        total = query.count()

        # PAGINATION
        results = (
            query.offset(skip)
            .limit(limit)
            .all()
        )

        history = [
            serialize_query(item)
            for item in results
        ]

        return {
            "status": "success",
            "data": history,
            "pagination": {
                "total": total,
                "skip": skip,
                "limit": limit,
                "has_more": (skip + limit) < total,
            },
        }

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "History fetch failed for user_id=%s",
            current_user.id,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to fetch history",
        ) from exc


# ─────────────────────────────────────────────
# GET — SINGLE QUERY
# ─────────────────────────────────────────────

@router.get("/{query_id}")
async def get_query_details(
    query_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:
        query = (
            db.query(QueryModel)
            .filter(
                QueryModel.id == query_id,
                QueryModel.user_id == current_user.id,
            )
            .first()
        )

        if not query:
            raise HTTPException(
                status_code=404,
                detail="Query not found",
            )

        return {
            "status": "success",
            "data": serialize_query(query),
        }

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Query detail fetch failed for query_id=%s",
            query_id,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to fetch query details",
        ) from exc


# ─────────────────────────────────────────────
# DELETE — SINGLE QUERY
# ─────────────────────────────────────────────

@router.delete("/{query_id}")
async def delete_query(
    query_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:
        query = (
            db.query(QueryModel)
            .filter(
                QueryModel.id == query_id,
                QueryModel.user_id == current_user.id,
            )
            .first()
        )

        if not query:
            raise HTTPException(
                status_code=404,
                detail="Query not found",
            )

        db.delete(query)
        db.commit()

        logger.info(
            "Deleted query_id=%s for user_id=%s",
            query_id,
            current_user.id,
        )

        return {
            "status": "success",
            "message": "Query deleted successfully",
        }

    except HTTPException:
        raise

    except Exception as exc:
        db.rollback()

        logger.exception(
            "Failed to delete query_id=%s",
            query_id,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to delete query",
        ) from exc


# ─────────────────────────────────────────────
# DELETE — ALL HISTORY
# ─────────────────────────────────────────────

@router.delete("")
async def clear_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:
        user_queries = (
            db.query(QueryModel)
            .filter(
                QueryModel.user_id == current_user.id
            )
        )

        count = user_queries.count()

        user_queries.delete(
            synchronize_session=False
        )

        db.commit()

        logger.info(
            "Cleared %s queries for user_id=%s",
            count,
            current_user.id,
        )

        return {
            "status": "success",
            "message": f"Deleted {count} queries",
            "deleted_count": count,
        }

    except Exception as exc:
        db.rollback()

        logger.exception(
            "Failed to clear history for user_id=%s",
            current_user.id,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to clear history",
        ) from exc
