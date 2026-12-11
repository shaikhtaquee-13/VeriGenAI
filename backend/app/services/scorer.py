
import logging
import re
from collections import defaultdict
from typing import Dict, List, Tuple
from urllib.parse import urlsplit

from app.models.schemas import Claim

logger = logging.getLogger(__name__)


# Confidence measures the strength of the evidence supporting
# the assessment, not whether the original claim is true.
#
# These are transparent heuristic values, not statistically
# calibrated probabilities.
_EVIDENCE_STRENGTH = {
    1: 45,
    2: 65,
    3: 78,
    4: 86,
}

MAX_CONFIDENCE = 95

VALID_STANCES = {
    "supports",
    "contradicts",
    "unclear",
}


class ScorerService:
    """Calculate evidence-strength confidence for verified claims."""

    def compute_confidence(
        self,
        claims: List[Claim]
    ) -> Tuple[int, str]:

        try:
            if not claims:
                logger.warning("No claims available for scoring")
                return 0, (
                    "No claims were available for evidence assessment."
                )

            claim_scores = []

            verdict_counts = {
                "supported": 0,
                "contradicted": 0,
                "mixed": 0,
                "insufficient": 0,
            }

            status_counts = {
                "verified": 0,
                "weak": 0,
                "unverified": 0,
            }

            for claim in claims:
                score = self._score_claim(claim)
                claim_scores.append(score)

                verdict_counts[claim.verdict] += 1
                status_counts[claim.status] += 1

            # Every extracted claim contributes equally.
            # Unsupported claims therefore lower the overall score.
            overall_score = round(
                sum(claim_scores) / len(claim_scores)
            )

            overall_score = max(
                0,
                min(MAX_CONFIDENCE, overall_score)
            )

            level = self._get_level(overall_score)

            reason = self._generate_explanation(
                overall_score,
                level,
                len(claims),
                verdict_counts,
                status_counts,
            )

            logger.info(
                "[Scorer] confidence=%d, claims=%d",
                overall_score,
                len(claims),
            )

            return overall_score, reason

        except Exception:
            logger.exception("Confidence computation failed")

            return 0, (
                "Confidence could not be calculated reliably."
            )

    # ── SOURCE NORMALIZATION ──────────────────────────────────────────────────

    def _normalize_source_domain(self, value: str) -> str:
        """
        Normalize a URL or publisher value into a comparable domain.

        Examples:
            https://www.Example.com/article/ -> example.com
            example.com                     -> example.com
        """

        if not value or not isinstance(value, str):
            return ""

        value = value.strip().lower()

        if not value:
            return ""

        try:
            # Handle values supplied as complete URLs.
            if "://" in value:
                parsed = urlsplit(value)
                hostname = parsed.hostname or ""
            else:
                # Handle publisher values that contain only a hostname.
                parsed = urlsplit("//" + value)
                hostname = parsed.hostname or ""

            hostname = hostname.strip().lower().rstrip(".")

            # Remove the common www prefix.
            if hostname.startswith("www."):
                hostname = hostname[4:]

            return hostname

        except (ValueError, TypeError):
            logger.warning("Could not normalize source value: %s", value)
            return ""

    def _get_source_key(self, item) -> str:
        """
        Identify the source responsible for an evidence passage.

        Rules:
        - All local knowledge-base passages share one source group.
        - Web passages are grouped by publisher domain.
        - Legacy evidence without source_type uses its URL domain.
        - Evidence without identifiable source information is grouped
          under one unknown source.
        """

        source_type = getattr(item, "source_type", None)

        if source_type == "local":
            return "__local_knowledge_base__"

        source_url = getattr(item, "source_url", None)
        publisher = getattr(item, "publisher", None)

        if source_type == "web" or source_type is None:

            domain = self._normalize_source_domain(
                source_url or publisher or ""
            )

            if domain:
                return f"web:{domain}"

        return "__unknown__"

    # ── GROUP EVIDENCE BY SOURCE ──────────────────────────────────────────────

    def _group_evidence_by_source(
        self,
        claim: Claim
    ) -> List[str]:
        """
        Group evidence by source to avoid counting repeated passages
        or multiple URLs from the same publisher as independent sources.

        All local knowledge-base passages are treated as one source.
        Web evidence is grouped by publisher domain.

        Evidence without identifiable source information is grouped
        together because its independence cannot be established.
        """

        source_stances: Dict[str, set] = defaultdict(set)

        for item in claim.evidence:

            stance = item.stance

            if stance not in VALID_STANCES:
                continue

            source_key = self._get_source_key(item)

            source_stances[source_key].add(stance)

        grouped_stances = []

        for stances in source_stances.values():

            has_support = "supports" in stances
            has_contradiction = "contradicts" in stances

            if has_support and has_contradiction:
                grouped_stances.append("unclear")

            elif has_support:
                grouped_stances.append("supports")

            elif has_contradiction:
                grouped_stances.append("contradicts")

            else:
                grouped_stances.append("unclear")

        return grouped_stances

    # ── CLAIM SCORING ─────────────────────────────────────────────────────────

    def _score_claim(self, claim: Claim) -> int:
        """Calculate confidence in the evidence-based claim assessment."""

        source_stances = self._group_evidence_by_source(claim)

        if not source_stances:
            return 0

        supporting = source_stances.count("supports")
        contradicting = source_stances.count("contradicts")
        unclear = source_stances.count("unclear")

        decisive_sources = supporting + contradicting

        if decisive_sources == 0:
            return 0

        # Check whether the evidence agrees with the reported verdict.
        verdict_matches = {
            "supported": supporting > 0 and contradicting == 0,
            "contradicted": contradicting > 0 and supporting == 0,
            "mixed": supporting > 0 and contradicting > 0,
            "insufficient": False,
        }

        if not verdict_matches.get(claim.verdict, False):
            # Do not reward inconsistent or insufficient assessments.
            return min(20, self._base_strength(decisive_sources))

        # More distinct publisher/source groups provide stronger coverage.
        base_score = self._base_strength(decisive_sources)

        # Unclear sources reduce the strength of the assessment.
        total_sources = len(source_stances)

        clarity_ratio = decisive_sources / total_sources

        score = base_score * clarity_ratio

        return max(0, min(MAX_CONFIDENCE, round(score)))

    def _base_strength(self, source_count: int) -> int:
        """Return the heuristic score for the number of decisive sources."""

        if source_count >= 5:
            return 90

        return _EVIDENCE_STRENGTH.get(
            source_count,
            45
        )

    # ── CONFIDENCE LEVEL ──────────────────────────────────────────────────────

    def _get_level(self, score: int) -> str:

        if score >= 75:
            return "high"

        if score >= 45:
            return "moderate"

        return "low"

    # ── EXPLANATION ───────────────────────────────────────────────────────────

    def _generate_explanation(
        self,
        score: int,
        level: str,
        total: int,
        verdict_counts: dict,
        status_counts: dict,
    ) -> str:

        if score >= 75:
            description = (
                "The available evidence provides strong support "
                "for the assessments."
            )

        elif score >= 45:
            description = (
                "The available evidence provides moderate support "
                "for the assessments."
            )

        else:
            description = (
                "The available evidence is limited, unclear, "
                "or inconsistent."
            )

        return (
            f"{description} "
            f"Evidence-strength confidence: {level} ({score}%). "
            f"Analysed {total} claim(s): "
            f"{verdict_counts['supported']} supported, "
            f"{verdict_counts['contradicted']} contradicted, "
            f"{verdict_counts['mixed']} mixed, "
            f"{verdict_counts['insufficient']} insufficient. "
            f"Statuses: "
            f"{status_counts['verified']} verified, "
            f"{status_counts['weak']} weak, "
            f"{status_counts['unverified']} unverified."
        )


# Backward-compatible function used by ask.py.
def compute_confidence(
    claims: List[Claim]
) -> Tuple[int, str]:

    service = ScorerService()

    return service.compute_confidence(claims)
