"""Analytics service for dashboard and query statistics"""

from __future__ import annotations

import logging

from collections import defaultdict

from datetime import (
    datetime,
    timedelta,
)

from typing import (
    Any,
    Dict,
    List,
)

from sqlalchemy.orm import Session

from app.models.query import Query

logger = logging.getLogger(__name__)


class AnalyticsService:
    """
    Service for dashboard analytics.
    """

    # ─────────────────────────────────────────────
    # HELPERS
    # ─────────────────────────────────────────────
    @staticmethod
    def _safe_round(
        value: float,
        decimals: int = 1,
    ) -> float:
        return round(value or 0, decimals)

    @staticmethod
    def _safe_list(value):
        """
        Ensures old DB integer values
        don't crash new array-based logic.
        """

        if isinstance(value, list):
            return value

        return []

    # ─────────────────────────────────────────────
    # DASHBOARD STATS
    # ─────────────────────────────────────────────
    @staticmethod
    def get_dashboard_stats(
        db: Session,
        user_id: int,
    ) -> Dict[str, Any]:

        try:

            queries = (
                db.query(Query)
                .filter(
                    Query.user_id == user_id
                )
                .all()
            )

            total_queries = len(queries)

            avg_confidence = (
                sum(q.confidence for q in queries)
                / total_queries
                if total_queries > 0
                else 0
            )

            total_verified = sum(
                len(
                    AnalyticsService._safe_list(
                        q.verified_claims
                    )
                )
                for q in queries
            )

            total_weak = sum(
                len(
                    AnalyticsService._safe_list(
                        q.weak_claims
                    )
                )
                for q in queries
            )

            total_unverified = sum(
                len(
                    AnalyticsService._safe_list(
                        q.unverified_claims
                    )
                )
                for q in queries
            )

            return {
                "total_queries":
                    total_queries,

                "avg_confidence":
                    AnalyticsService._safe_round(
                        avg_confidence
                    ),

                "total_verified":
                    total_verified,

                "total_weak":
                    total_weak,

                "total_unverified":
                    total_unverified,
            }

        except Exception as e:

            logger.error(
                f"Dashboard stats error: {e}"
            )

            return {
                "total_queries": 0,
                "avg_confidence": 0,
                "total_verified": 0,
                "total_weak": 0,
                "total_unverified": 0,
            }

    # ─────────────────────────────────────────────
    # CONFIDENCE TREND
    # ─────────────────────────────────────────────
    @staticmethod
    def get_confidence_trends(
        db: Session,
        user_id: int,
        days: int = 30,
    ) -> List[Dict[str, Any]]:

        try:

            start_date = (
                datetime.utcnow()
                - timedelta(days=days)
            )

            queries = (
                db.query(Query)
                .filter(
                    Query.user_id == user_id
                )
                .filter(
                    Query.created_at
                    >= start_date
                )
                .order_by(
                    Query.created_at.asc()
                )
                .all()
            )

            grouped = defaultdict(list)

            for query in queries:

                key = (
                    query.created_at
                    .date()
                    .isoformat()
                )

                grouped[key].append(
                    query.confidence
                )

            result = []

            current_date = (
                datetime.utcnow().date()
            )

            for i in range(days):

                date = (
                    current_date
                    - timedelta(
                        days=days - 1 - i
                    )
                ).isoformat()

                scores = grouped.get(
                    date,
                    [],
                )

                avg = (
                    sum(scores)
                    / len(scores)
                    if scores
                    else 0
                )

                result.append({
                    "date": date,

                    "confidence":
                        AnalyticsService._safe_round(
                            avg
                        ),

                    "queries":
                        len(scores),
                })

            return result

        except Exception as e:

            logger.error(
                f"Confidence trend error: {e}"
            )

            return []

    # ─────────────────────────────────────────────
    # QUERY ACTIVITY
    # ─────────────────────────────────────────────
    @staticmethod
    def get_activity_chart(
        db: Session,
        user_id: int,
        days: int = 7,
    ) -> List[Dict[str, Any]]:

        try:

            start_date = (
                datetime.utcnow()
                - timedelta(days=days)
            )

            queries = (
                db.query(Query)
                .filter(
                    Query.user_id == user_id
                )
                .filter(
                    Query.created_at
                    >= start_date
                )
                .all()
            )

            daily = defaultdict(int)

            for query in queries:

                day = (
                    query.created_at
                    .strftime("%a")
                )

                daily[day] += 1

            ordered_days = [
                "Mon",
                "Tue",
                "Wed",
                "Thu",
                "Fri",
                "Sat",
                "Sun",
            ]

            return [
                {
                    "day": day,

                    "queries":
                        daily.get(day, 0),
                }
                for day in ordered_days
            ]

        except Exception as e:

            logger.error(
                f"Activity chart error: {e}"
            )

            return []

    # ─────────────────────────────────────────────
    # CLAIM DISTRIBUTION
    # ─────────────────────────────────────────────
    @staticmethod
    def get_claim_distribution(
        db: Session,
        user_id: int,
    ) -> List[Dict[str, Any]]:

        try:

            queries = (
                db.query(Query)
                .filter(
                    Query.user_id == user_id
                )
                .all()
            )

            verified = sum(
                len(
                    AnalyticsService._safe_list(
                        q.verified_claims
                    )
                )
                for q in queries
            )

            weak = sum(
                len(
                    AnalyticsService._safe_list(
                        q.weak_claims
                    )
                )
                for q in queries
            )

            unverified = sum(
                len(
                    AnalyticsService._safe_list(
                        q.unverified_claims
                    )
                )
                for q in queries
            )

            total = (
                verified
                + weak
                + unverified
            )

            if total == 0:

                return [
                    {
                        "name":
                            "Verified",
                        "value": 0,
                        "pct": 0,
                    },
                    {
                        "name":
                            "Weak",
                        "value": 0,
                        "pct": 0,
                    },
                    {
                        "name":
                            "Unverified",
                        "value": 0,
                        "pct": 0,
                    },
                ]

            return [
                {
                    "name": "Verified",

                    "value": verified,

                    "pct":
                        round(
                            verified
                            / total
                            * 100,
                            1,
                        ),
                },

                {
                    "name": "Weak",

                    "value": weak,

                    "pct":
                        round(
                            weak
                            / total
                            * 100,
                            1,
                        ),
                },

                {
                    "name":
                        "Unverified",

                    "value":
                        unverified,

                    "pct":
                        round(
                            unverified
                            / total
                            * 100,
                            1,
                        ),
                },
            ]

        except Exception as e:

            logger.error(
                f"Claim distribution error: {e}"
            )

            return []

    # ─────────────────────────────────────────────
    # RECENT QUERIES
    # ─────────────────────────────────────────────
    @staticmethod
    def get_recent_queries(
        db: Session,
        user_id: int,
        limit: int = 5,
    ) -> List[Dict[str, Any]]:

        try:

            queries = (
                db.query(Query)
                .filter(
                    Query.user_id == user_id
                )
                .order_by(
                    Query.created_at.desc()
                )
                .limit(limit)
                .all()
            )

            return [
                {
                    "id":
                        q.id,

                    "question":
                        q.question,

                    "confidence":
                        round(
                            q.confidence,
                            1,
                        ),

                    "verified_claims":
                        AnalyticsService._safe_list(
                            q.verified_claims
                        ),

                    "weak_claims":
                        AnalyticsService._safe_list(
                            q.weak_claims
                        ),

                    "unverified_claims":
                        AnalyticsService._safe_list(
                            q.unverified_claims
                        ),

                    "created_at":
                        q.created_at.isoformat(),
                }
                for q in queries
            ]

        except Exception as e:

            logger.error(
                f"Recent queries error: {e}"
            )

            return []