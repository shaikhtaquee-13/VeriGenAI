"""Dashboard API routes"""

from __future__ import annotations

import logging

from typing import Any, Dict

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.services.analytics_service import AnalyticsService

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["dashboard"],
)


# ─────────────────────────────────────────────
# DASHBOARD STATS
# ─────────────────────────────────────────────
@router.get("/stats")
async def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:

        stats = AnalyticsService.get_dashboard_stats(
            db,
            current_user.id,
        )

        return {
            "status": "success",
            "data": stats,
        }

    except Exception as e:

        logger.error(
            f"Dashboard stats error: {e}"
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch dashboard statistics",
        )


# ─────────────────────────────────────────────
# CONFIDENCE TRENDS
# ─────────────────────────────────────────────
@router.get("/trends")
async def get_confidence_trends(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:

        if days < 1 or days > 365:

            raise HTTPException(
                status_code=400,
                detail="days must be between 1 and 365",
            )

        trends = AnalyticsService.get_confidence_trends(
            db,
            current_user.id,
            days,
        )

        return {
            "status": "success",
            "data": trends,
        }

    except HTTPException:
        raise

    except Exception as e:

        logger.error(
            f"Confidence trends error: {e}"
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to fetch confidence trends",
        )


# ─────────────────────────────────────────────
# QUERY ACTIVITY
# ─────────────────────────────────────────────
@router.get("/activity")
async def get_activity_chart(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:

        if days < 1 or days > 365:

            raise HTTPException(
                status_code=400,
                detail="days must be between 1 and 365",
            )

        activity = AnalyticsService.get_activity_chart(
            db,
            current_user.id,
            days,
        )

        return {
            "status": "success",
            "data": activity,
        }

    except HTTPException:
        raise

    except Exception as e:

        logger.error(
            f"Activity chart error: {e}"
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to fetch activity chart",
        )


# ─────────────────────────────────────────────
# CLAIM DISTRIBUTION
# ─────────────────────────────────────────────
@router.get("/distribution")
async def get_claim_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:

        distribution = (
            AnalyticsService.get_claim_distribution(
                db,
                current_user.id,
            )
        )

        return {
            "status": "success",
            "data": distribution,
        }

    except Exception as e:

        logger.error(
            f"Claim distribution error: {e}"
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to fetch claim distribution",
        )


# ─────────────────────────────────────────────
# RECENT QUERIES
# ─────────────────────────────────────────────
@router.get("/recent")
async def get_recent_queries(
    limit: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    try:

        if limit < 1 or limit > 50:

            raise HTTPException(
                status_code=400,
                detail="limit must be between 1 and 50",
            )

        recent_queries = (
            AnalyticsService.get_recent_queries(
                db,
                current_user.id,
                limit,
            )
        )

        return {
            "status": "success",
            "data": recent_queries,
        }

    except HTTPException:
        raise

    except Exception as e:

        logger.error(
            f"Recent queries error: {e}"
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to fetch recent queries",
        )