"""Playground API routes"""

from __future__ import annotations

import logging
import time

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from pydantic import (
    BaseModel,
    Field,
)

from sqlalchemy.orm import Session

from app.db.database import get_db

from app.models.query import Query
from app.models.schemas import (
    AskResponse,
    Source,
)

from app.services.llm import (
    get_llm_service,
)

from app.services.rag import (
    get_rag_system,
)

from app.services.verifier import (
    VerifierService,
)

from app.services.scorer import (
    ScorerService,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1",
    tags=["playground"],
)


# ─────────────────────────────────────────────
# REQUEST MODEL
# ─────────────────────────────────────────────
class PlaygroundRequest(BaseModel):

    question: str = Field(
        ...,
        min_length=3,
        max_length=1000,
    )

    user_id: int | None = None

    model_config = {
        "str_strip_whitespace": True
    }


# ─────────────────────────────────────────────
# TEMP AUTH
# Replace later with JWT auth
# ─────────────────────────────────────────────
def get_current_user_id() -> int:
    return 1


# ─────────────────────────────────────────────
# PLAYGROUND ENDPOINT
# ─────────────────────────────────────────────
@router.post(
    "/playground",
    response_model=AskResponse,
)
async def playground(
    payload: PlaygroundRequest,

    db: Session = Depends(get_db),

    user_id: int = Depends(
        get_current_user_id
    ),
) -> AskResponse:

    start_time = time.time()

    try:

        question = payload.question.strip()

        if not question:

            raise HTTPException(
                status_code=400,
                detail="Question cannot be empty",
            )

        logger.info(
            f"Playground request: {question[:100]}"
        )

        # ─────────────────────────
        # RAG RETRIEVAL
        # ─────────────────────────
        rag_system = get_rag_system()

        if not rag_system.is_initialized():

            logger.info(
                "Initializing RAG system..."
            )

            rag_system.initialize()

        retrieved_docs = (
            rag_system.search_similar_docs(
                question,
                top_k=3,
            )
        )

        context_docs = [
            doc
            for doc, score
            in retrieved_docs
        ]

        context_text = "\n".join(
            context_docs
        )

        # ─────────────────────────
        # LLM GENERATION
        # ─────────────────────────
        llm_service = get_llm_service()

        answer = llm_service.generate(
            question,
            context=context_text,
        )

        # ─────────────────────────
        # CLAIM VERIFICATION
        # ─────────────────────────
        verifier = VerifierService()

        extracted_claims = (
            verifier.extract_claims(
                answer
            )
        )

        verified_claims = (
            verifier.verify_claims(
                extracted_claims,
                context_docs,
            )
        )

        # ─────────────────────────
        # CONFIDENCE SCORING
        # ─────────────────────────
        scorer = ScorerService()

        confidence, reason = (
            scorer.compute_confidence(
                verified_claims
            )
        )

        # ─────────────────────────
        # SOURCES
        # ─────────────────────────
        sources = [
            Source(
                title=(
                    doc[:100] + "..."
                    if len(doc) > 100
                    else doc
                ),
                relevance=round(
                    score,
                    2,
                ),
            )
            for doc, score
            in retrieved_docs
        ]

        # ─────────────────────────
        # RESPONSE TIME
        # ─────────────────────────
        response_time = int(
            (
                time.time()
                - start_time
            )
            * 1000
        )

        # ─────────────────────────
        # SAVE QUERY
        # ─────────────────────────
        try:

            db_query = Query(
                user_id=user_id,

                question=question,

                answer=answer,

                confidence=confidence,

                verified_claims=[
                    c.text
                    for c in verified_claims
                    if c.status
                    == "verified"
                ],

                weak_claims=[
                    c.text
                    for c in verified_claims
                    if c.status
                    == "weak"
                ],

                unverified_claims=[
                    c.text
                    for c in verified_claims
                    if c.status
                    == "unverified"
                ],

                sources=[
                    {
                        "title": s.title,
                        "relevance": s.relevance,
                    }
                    for s in sources
                ],

                response_time=response_time,
            )

            db.add(db_query)

            db.commit()

        except Exception as save_error:

            db.rollback()

            logger.warning(
                f"Failed to save query: {save_error}"
            )

        logger.info(
            f"Playground success | confidence={confidence}"
        )

        # ─────────────────────────
        # RESPONSE
        # ─────────────────────────
        return AskResponse(
            answer=answer,

            confidence=confidence,

            reason=reason,

            claims=verified_claims,

            sources=sources,
        )

    except HTTPException:
        raise

    except RuntimeError as e:

        logger.error(
            f"LLM runtime error: {e}"
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e),
        )

    except Exception as e:

        logger.error(
            f"Unexpected playground error: {e}"
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error",
        )