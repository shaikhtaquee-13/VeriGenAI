
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator


class AskRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        description="Question or factual claim submitted by the user.",
    )

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Question cannot be empty.")

        return value


class Evidence(BaseModel):
    text: str = Field(
        ...,
        description="Evidence passage used to evaluate a claim.",
    )

    source_title: Optional[str] = Field(
        default=None,
        description="Title of the evidence source.",
    )

    source_url: Optional[str] = Field(
        default=None,
        description="URL of the external source, if available.",
    )

    publisher: Optional[str] = Field(
        default=None,
        description="Publisher or domain associated with the source.",
    )

    published_at: Optional[str] = Field(
        default=None,
        description="Publication date, if available.",
    )

    relevance: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Retrieval relevance score, not a truth score.",
    )

    source_type: Optional[Literal["local", "web"]] = Field(
        default=None,
        description="Origin of the evidence: local knowledge base or web.",
    )

    stance: Literal["supports", "contradicts", "unclear"] = Field(
        ...,
        description="How the evidence relates to the claim.",
    )


class Claim(BaseModel):
    text: str = Field(
        ...,
        description="Original factual claim being evaluated.",
    )

    status: Literal["verified", "weak", "unverified"] = Field(
        ...,
        description="Verification status of the claim.",
    )

    verdict: Literal[
        "supported",
        "contradicted",
        "mixed",
        "insufficient",
    ] = Field(
        ...,
        description="Overall evidence-based verdict for the claim.",
    )

    evidence: List[Evidence] = Field(
        default_factory=list,
        description="Evidence used to evaluate the claim.",
    )


class Source(BaseModel):
    title: str

    relevance: float = Field(
        ge=0.0,
        le=1.0,
    )

    url: Optional[str] = None
    publisher: Optional[str] = None
    published_at: Optional[str] = None
    excerpt: Optional[str] = None

    source_type: Optional[Literal["local", "web"]] = Field(
        default=None,
        description="Origin of the source: local knowledge base or web search.",
    )


class AskResponse(BaseModel):
    answer: str

    intent: Literal[
        "verification",
        "explanation",
        "both",
    ] = Field(
        ...,
        description="Detected intent of the user's request.",
    )

    confidence: int = Field(
        ge=0,
        le=100,
        description="Heuristic evidence-strength score, not a probability.",
    )

    reason: str

    claims: List[Claim] = Field(default_factory=list)

    sources: List[Source] = Field(default_factory=list)

    overall_verdict: Literal[
        "supported",
        "contradicted",
        "mixed",
        "insufficient",
    ] = "insufficient"

    model_config = {
        "json_schema_extra": {
            "example": {
                "answer": "Photosynthesis produces oxygen.",
                "intent": "verification",
                "confidence": 85,
                "reason": "The claim is supported by relevant evidence.",
                "claims": [
                    {
                        "text": "Photosynthesis produces oxygen.",
                        "status": "verified",
                        "verdict": "supported",
                        "evidence": [
                            {
                                "text": "Plants release oxygen during photosynthesis.",
                                "source_title": "Photosynthesis Basics",
                                "source_url": None,
                                "publisher": None,
                                "published_at": None,
                                "relevance": 0.92,
                                "source_type": "local",
                                "stance": "supports",
                            }
                        ],
                    }
                ],
                "sources": [],
                "overall_verdict": "supported",
            }
        }
    }
