from __future__ import annotations

import logging
import re
import time

from urllib.parse import (
    parse_qsl,
    urlencode,
    urlsplit,
    urlunsplit,
)

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies import get_current_user
from app.models.query import Query as QueryModel
from app.models.schemas import AskRequest, AskResponse, Source, Claim
from app.services.llm import generate_answer
from app.services.intent_classifier import classify_intent
from app.services.claim_extractor import extract_claims
from app.services.verifier import VerifierService
from app.services.scorer import compute_confidence
from app.services.rag import get_rag_system
from app.services.web_search import search_web


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1",
    tags=["VeriGen"],
)

rag = get_rag_system()
verifier = VerifierService()

# Experimental threshold for local RAG retrieval.
LOCAL_RELEVANCE_THRESHOLD = 0.50


# Common URL tracking parameters.
# These are removed only for URL comparison and deduplication.
TRACKING_PARAMETERS = {
    "fbclid",
    "gclid",
    "dclid",
    "msclkid",
    "yclid",
    "igshid",
    "mc_cid",
    "mc_eid",
    "ref_src",
    "ref_url",
}

FACTUAL_WH_QUESTION = re.compile(
    r"^(?:"
    r"who\b|when\b|where\b|which\b|whose\b|"
    r"what\s+(?:year|date|day|country|city|person|team|"
    r"company|organization|event|number|percentage|amount)\b|"
    r"how\s+(?:many|much|old|long)\b"
    r")",
    flags=re.IGNORECASE,
)


# ── URL AND METADATA HELPERS ──────────────────────────────────────────────


def clamp_relevance(value) -> float:
    """Keep retrieval relevance within the schema's 0–1 range."""

    try:
        return max(0.0, min(1.0, float(value)))
    except (TypeError, ValueError):
        return 0.0


def normalize_url(url: str | None) -> str | None:
    """
    Normalize a URL for duplicate detection.

    This function:
    - Normalizes the scheme and hostname.
    - Removes default HTTP/HTTPS ports.
    - Removes common tracking parameters.
    - Removes URL fragments.
    - Normalizes trailing slashes.
    - Preserves meaningful query parameters.

    The original URL is retained separately for display.
    """

    if not url:
        return None

    try:
        parsed = urlsplit(url.strip())

        scheme = parsed.scheme.lower()

        if scheme not in {"http", "https"}:
            return url.strip()

        hostname = parsed.hostname

        if not hostname:
            return url.strip()

        hostname = hostname.lower()

        # Preserve non-default ports.
        port = parsed.port

        if port is not None:
            if not (
                (scheme == "http" and port == 80)
                or (scheme == "https" and port == 443)
            ):
                hostname = f"{hostname}:{port}"

        # Preserve authentication information if present.
        if parsed.username:
            auth = parsed.username

            if parsed.password:
                auth += f":{parsed.password}"

            hostname = f"{auth}@{hostname}"

        path = parsed.path or "/"

        # Remove trailing slash except for the root path.
        if path != "/":
            path = path.rstrip("/")

        # Remove tracking parameters while retaining meaningful ones.
        query_parameters = parse_qsl(
            parsed.query,
            keep_blank_values=True,
        )

        filtered_parameters = []

        for key, value in query_parameters:
            normalized_key = key.lower()

            if normalized_key.startswith("utm_"):
                continue

            if normalized_key in TRACKING_PARAMETERS:
                continue

            filtered_parameters.append((key, value))

        normalized_query = urlencode(filtered_parameters)

        return urlunsplit(
            (
                scheme,
                hostname,
                path,
                normalized_query,
                "",
            )
        )

    except (ValueError, TypeError):
        logger.warning("Unable to normalize URL: %s", url)
        return url.strip()


def get_publisher(url: str | None) -> str | None:
    """
    Publisher identification is intentionally not inferred
    from a URL hostname.

    A website domain does not necessarily identify the actual
    publisher or organization responsible for an article.

    Return None unless publisher metadata is explicitly supplied
    by the retrieval provider.
    """

    return None


def is_factual_wh_question(question: str) -> bool:
    """
    Identify factual WH-questions that need question answering
    rather than proposition verification.
    """

    text = question.strip()

    return (
        text.endswith("?")
        and bool(FACTUAL_WH_QUESTION.match(text))
    )


def merge_evidence_metadata(
    existing: dict,
    incoming: dict,
) -> dict:
    """
    Merge metadata from duplicate evidence records.

    The record with the higher retrieval relevance is preferred
    for the excerpt and title.

    Missing metadata is filled using the other record.
    """

    existing_relevance = clamp_relevance(
        existing.get("relevance", 0.0)
    )

    incoming_relevance = clamp_relevance(
        incoming.get("relevance", 0.0)
    )

    if incoming_relevance > existing_relevance:
        preferred = incoming
        secondary = existing
    else:
        preferred = existing
        secondary = incoming

    merged = dict(preferred)

    # Preserve useful metadata from either record.
    for field in (
        "title",
        "url",
        "publisher",
        "published_at",
        "content",
    ):
        if not merged.get(field) and secondary.get(field):
            merged[field] = secondary[field]

    # Prefer the higher retrieval relevance.
    merged["relevance"] = max(
        existing_relevance,
        incoming_relevance,
    )

    # Preserve original source URL for display.
    if not merged.get("url"):
        merged["url"] = (
            existing.get("url")
            or incoming.get("url")
        )

    return merged


# ── EVIDENCE RETRIEVAL ────────────────────────────────────────────────────


def retrieve_local_evidence(query: str) -> list[dict]:
    """Retrieve sufficiently relevant local RAG passages."""

    evidence = []

    try:
        if not rag.is_initialized():
            logger.warning("RAG system is not initialized")
            return evidence

        results = rag.search_similar_docs(
            query,
            top_k=3,
        )

        for document, score in results:
            relevance = clamp_relevance(score)
            content = str(document).strip()

            if not content:
                continue

            if relevance < LOCAL_RELEVANCE_THRESHOLD:
                continue

            evidence.append({
                "title": "Local knowledge base excerpt",
                "content": content,
                "relevance": relevance,
                "url": None,
                "publisher": None,
                "published_at": None,
                "source_type": "local",
            })

    except Exception:
        logger.exception("Local RAG retrieval failed")

    return evidence


def retrieve_web_evidence(query: str) -> list[dict]:
    """Retrieve real web results relevant to a query."""

    try:
        results = search_web(
            query=query,
            max_results=3,
        )

        evidence = []

        for item in results:
            content = (item.get("content") or "").strip()
            url = item.get("url")

            if not content:
                continue

            evidence.append({
                "title": item.get("title") or "Untitled source",
                "content": content,
                "relevance": clamp_relevance(
                    item.get("relevance", 0.0)
                ),
                "url": url,
                # Do not mistake the hostname for the publisher.
                "publisher": item.get("publisher"),
                "published_at": item.get("published_at"),
                "source_type": "web",
            })

        return evidence

    except Exception:
        logger.exception("Tavily retrieval failed")
        return []


def retrieve_claim_evidence(claim: str) -> list[dict]:
    """Combine local and web evidence for a single claim."""

    local_evidence = retrieve_local_evidence(claim)
    web_evidence = retrieve_web_evidence(claim)

    return deduplicate_evidence(
        local_evidence + web_evidence
    )


# ── EVIDENCE DEDUPLICATION ────────────────────────────────────────────────


def deduplicate_evidence(
    evidence_items: list[dict],
) -> list[dict]:
    """
    Remove duplicate evidence records.

    External sources:
    - Deduplicate using normalized URLs.
    - Merge metadata when duplicate URLs are found.
    - Keep different URLs as separate sources, even when their
      excerpts contain identical text.

    Local evidence:
    - Deduplicate identical passages because local RAG passages
      do not have independent external source URLs.
    """

    combined = []

    url_positions = {}
    seen_local_content = set()

    for item in evidence_items:
        content = (item.get("content") or "").strip()

        if not content:
            continue

        source_url = item.get("url")
        normalized = normalize_url(source_url)

        # External evidence with a URL.
        if normalized:

            if normalized in url_positions:
                position = url_positions[normalized]

                combined[position] = merge_evidence_metadata(
                    combined[position],
                    item,
                )

                continue

            url_positions[normalized] = len(combined)
            combined.append(dict(item))
            continue

        # Local evidence or evidence without a URL.
        # Deduplicate identical passages only within this group.
        content_key = content.casefold()

        if content_key in seen_local_content:
            continue

        seen_local_content.add(content_key)

        combined.append(dict(item))

    return combined


# ── LLM CONTEXT ───────────────────────────────────────────────────────────


def build_context(evidence_items: list[dict]) -> str:
    """Build the context passed to the answer-generation model."""

    if not evidence_items:
        return ""

    sections = []

    for index, item in enumerate(evidence_items, start=1):
        sections.append(
            f"Source {index}: {item.get('title', 'Untitled')}\n"
            f"Content: {item.get('content', '')}\n"
            f"URL: {item.get('url') or 'Not available'}"
        )

    return "\n\n".join(sections)


# ── VERDICT AGGREGATION ───────────────────────────────────────────────────


def determine_overall_verdict(claims) -> str:
    """Aggregate individual claim verdicts conservatively."""

    if not claims:
        return "insufficient"

    verdicts = [claim.verdict for claim in claims]

    if "mixed" in verdicts:
        return "mixed"

    has_supported = "supported" in verdicts
    has_contradicted = "contradicted" in verdicts

    if has_supported and has_contradicted:
        return "mixed"

    if has_contradicted:
        return "contradicted"

    if all(verdict == "supported" for verdict in verdicts):
        return "supported"

    if has_supported:
        return "mixed"

    return "insufficient"


# ── RESPONSE SOURCES ──────────────────────────────────────────────────────


def build_sources(evidence_items: list[dict]) -> list[Source]:
    """Convert retrieved evidence into response source objects."""

    sources = []

    seen_urls = set()
    seen_local_content = set()

    for item in evidence_items:
        url = item.get("url")
        title = item.get("title") or "Untitled source"
        content = (item.get("content") or "").strip()

        normalized = normalize_url(url)

        if normalized:
            if normalized in seen_urls:
                continue

            seen_urls.add(normalized)

        else:
            # Local evidence has no external URL.
            content_key = content.casefold()

            if content_key in seen_local_content:
                continue

            seen_local_content.add(content_key)

        sources.append(
            Source(
                title=title,
                relevance=clamp_relevance(
                    item.get("relevance", 0.0)
                ),
                # Keep the original URL for the user.
                url=url,
                publisher=item.get("publisher"),
                published_at=item.get("published_at"),
                excerpt=content,
                source_type=item.get("source_type"),
            )
        )

    return sources


def retrieve_explanation_context(question: str) -> list[dict]:
    """
    Retrieve local context for explanations.
    Use Tavily when local RAG has no sufficiently relevant results.
    This does not create verification claims.
    """

    local_evidence = retrieve_local_evidence(question)

    if local_evidence:
        logger.info(
            "Using %d local evidence items for explanation",
            len(local_evidence),
        )
        return local_evidence

    logger.info(
        "No sufficiently relevant local evidence found. "
        "Falling back to Tavily for explanation."
    )

    web_evidence = retrieve_web_evidence(question)

    logger.info(
        "Retrieved %d web evidence items for explanation",
        len(web_evidence),
    )

    return web_evidence


# ── ASK ENDPOINT ─────────────────────────────────────────────────────────


@router.post(
    "/ask",
    response_model=AskResponse,
    summary="Ask a question and receive an evidence-based response",
)
def ask(
    payload: AskRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> AskResponse:

    start_time = time.time()

    # STEP 1: INPUT VALIDATION

    question = (payload.question or "").strip()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty",
        )

    logger.info("Received question: %s", question[:100])

    # STEP 2: INTENT CLASSIFICATION

    try:
        intent = classify_intent(question)

        logger.info("Detected intent: %s", intent)

    except Exception as exc:
        logger.exception("Intent classification failed")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to classify the question. Check Ollama.",
        ) from exc

    # STEP 3: EXTRACT CLAIMS FROM ORIGINAL USER INPUT

    try:
        claims_to_verify = extract_claims(
            question,
            intent,
        )

        logger.info(
            "Extracted %d claims from original input",
            len(claims_to_verify),
        )

    except Exception as exc:
        logger.exception("Claim extraction failed")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to extract claims from the question.",
        ) from exc

    factual_question = is_factual_wh_question(question)

    # STEP 4: RETRIEVE EVIDENCE

    all_evidence = []
    evidence_by_claim = []

    if claims_to_verify:

        # Verify each extracted proposition independently.
        for claim_text in claims_to_verify:

            claim_evidence = retrieve_claim_evidence(
                claim_text
            )

            evidence_by_claim.append(
                (claim_text, claim_evidence)
            )

            all_evidence.extend(claim_evidence)

    elif factual_question:

        # A factual WH-question is a question-answering request.
        # Do not send the question itself to the claim verifier.
        # Search the web using the original question.
        logger.info(
            "Retrieving web evidence for factual WH-question"
        )

        all_evidence = retrieve_web_evidence(question)

    else:

        # Explanation-only requests benefit from relevant local
        # context but do not enter the verification pipeline.
        all_evidence = retrieve_explanation_context(question)

    all_evidence = deduplicate_evidence(all_evidence)

    logger.info(
        "Collected %d evidence items",
        len(all_evidence),
    )

    # STEP 5: GENERATE ANSWER

    context_text = build_context(all_evidence)

    try:
        logger.info("Generating LLM response")

        try:
            answer = generate_answer(
                question,
                context=context_text,
            )

        except TypeError:
            # Backward compatibility with the older function signature.
            answer = generate_answer(question)

        answer = (
            str(answer).strip()
            if answer
            else "No response generated."
        )

    except RuntimeError as exc:
        logger.exception("LLM runtime error")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        logger.exception("Unexpected answer generation error")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate AI response",
        ) from exc

    # STEP 6: VERIFY EXTRACTED CLAIMS

    verified_claims = []

    for claim_text, claim_evidence in evidence_by_claim:

        try:
            claim_result = verifier.verify_claims(
                [claim_text],
                claim_evidence,
            )

            if claim_result:
                verified_claims.extend(claim_result)

        except Exception:
            logger.exception(
                "Verification failed for claim: %s",
                claim_text,
            )

            # Preserve the original claim as unverified if
            # evidence evaluation fails.
            verified_claims.append(
                Claim(
                    text=claim_text,
                    status="unverified",
                    verdict="insufficient",
                    evidence=[],
                )
            )

    # STEP 7: CONFIDENCE SCORING

    if verified_claims:

        try:
            confidence, reason = compute_confidence(
                verified_claims
            )

            confidence = max(
                0,
                min(100, int(round(float(confidence)))),
            )

        except Exception:
            logger.exception("Confidence scoring failed")

            confidence = 0
            reason = "Confidence scoring unavailable."

    elif factual_question:

        confidence = 0
        reason = (
            "This is a factual question answered using retrieved "
            "sources. No proposition was submitted for verification, "
            "so a verification confidence score is not assigned."
        )

    elif intent == "explanation":

        confidence = 0
        reason = (
            "This is an explanatory response. "
            "No factual claim was submitted for verification."
        )

    else:

        confidence = 0
        reason = (
            "No claims could be safely extracted for verification."
        )

    overall_verdict = determine_overall_verdict(
        verified_claims
    )

    # STEP 8: BUILD SOURCES

    sources = build_sources(all_evidence)

    # STEP 9: PROCESSING TIME

    processing_time = round(
        time.time() - start_time,
        2,
    )

    logger.info(
        "Request completed in %.2f seconds",
        processing_time,
    )

    # STEP 10: PERSIST CHAT RESULT

    # Store complete claim/evidence metadata as JSON-compatible data.
    # The Query model keeps claims grouped by their existing status.
    claims_data = [
        claim.model_dump(mode="json")
        for claim in verified_claims
    ]

    verified_claims_data = [
        claim for claim in claims_data
        if claim.get("status") == "verified"
    ]

    weak_claims_data = [
        claim for claim in claims_data
        if claim.get("status") == "weak"
    ]

    unverified_claims_data = [
        claim for claim in claims_data
        if claim.get("status") == "unverified"
    ]

    sources_data = [
        source.model_dump(mode="json")
        for source in sources
    ]

    query_record = QueryModel(
        user_id=current_user.id,
        question=question,
        answer=answer,
        intent=intent,
        confidence=float(confidence),
        verified_claims=verified_claims_data,
        weak_claims=weak_claims_data,
        unverified_claims=unverified_claims_data,
        sources=sources_data,
        response_time=processing_time,
    )

    try:
        db.add(query_record)
        db.commit()
        db.refresh(query_record)

        logger.info(
            "Saved query %s for user %s",
            query_record.id,
            current_user.id,
        )

    except Exception as exc:
        db.rollback()

        logger.exception(
            "Failed to persist query for user %s",
            current_user.id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=(
                "The response was generated, but it could not be "
                "saved to your history. Please try again."
            ),
        ) from exc

    # STEP 11: RESPONSE

    return AskResponse(
        answer=answer,
        intent=intent,
        confidence=confidence,
        reason=reason,
        claims=verified_claims,
        sources=sources,
        overall_verdict=overall_verdict,
    )