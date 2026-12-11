import json
import logging
import re
import requests

from typing import Literal

logger = logging.getLogger(__name__)

# Ollama configuration
OLLAMA_URL = "http://localhost:11434/api/generate"
DEFAULT_MODEL = "llama3.2:latest"
REQUEST_TIMEOUT = 30

Intent = Literal["verification", "explanation", "both"]


class IntentClassifier:
    """
    Classifies user input into verification, explanation, or both.

    Deterministic rules handle clear user intentions first.
    Ollama is used for inputs that remain ambiguous.
    """

    EXPLANATION_START = re.compile(
        r"^(?:"
        r"explain|describe|teach\s+me|"
        r"help\s+me\s+understand|"
        r"what\s+is|what\s+are|"
        r"how\s+does|how\s+do|how\s+did|how\s+can|"
        r"why\s+does|why\s+do|why\s+did|"
        r"tell\s+me\s+about|"
        r"give\s+me\s+an?\s+overview\s+of"
        r")\b",
        flags=re.IGNORECASE,
    )

    VERIFICATION_CUES = re.compile(
        r"\b(?:"
        r"verify|fact[\s-]?check|check\s+whether|"
        r"check\s+if|is\s+it\s+true|"
        r"true\s+or\s+false|"
        r"accurate|accuracy|"
        r"supported\s+by\s+evidence|"
        r"validate\s+this|"
        r"confirm\s+whether"
        r")\b",
        flags=re.IGNORECASE,
    )

    EXPLANATION_CUES = re.compile(
        r"\b(?:"
        r"explain|explanation|"
        r"why|how|reasoning|"
        r"elaborate|in\s+detail"
        r")\b",
        flags=re.IGNORECASE,
    )

    FACTUAL_WH_QUESTION = re.compile(
        r"^(?:"
        r"who|when|where|which|whose|"
        r"what\s+(?:year|date|day|country|city|person|team|"
        r"company|organization|event|number|percentage|amount)|"
        r"how\s+many|how\s+much|"
        r"how\s+old|how\s+long"
        r")\b",
        flags=re.IGNORECASE,
    )

    def __init__(self, model: str = DEFAULT_MODEL):
        self.model = model

    def _classify_deterministically(self, question: str):
        """
        Return a deterministic intent when the wording is clear.
        Return None when Ollama should classify an ambiguous request.
        """

        text = question.strip()
        starts_with_explanation = bool(
            self.EXPLANATION_START.search(text)
        )
        has_verification_cue = bool(
            self.VERIFICATION_CUES.search(text)
        )
        has_explanation_cue = bool(
            self.EXPLANATION_CUES.search(text)
        )

        # Explicitly asking for verification and explanation.
        if has_verification_cue and has_explanation_cue:
            return "both"

        # Explicit fact-checking request.
        if has_verification_cue:
            return "verification"

        # Clear explanation request.
        if starts_with_explanation:
            return "explanation"

        # A factual WH-question needs evidence-based answering.
        # It is not itself a proposition that can be verified.
        if self.FACTUAL_WH_QUESTION.search(text):
            return "verification"

        # A declarative factual statement should not be treated
        # as an explanation merely because Ollama says so.
        if text.endswith(".") and not text.endswith("..."):
            return "verification"

        # A yes/no question is normally a verification request.
        if re.match(
            r"^(?:is|are|am|was|were|do|does|did|"
            r"can|could|will|would|should|has|have|had)\b",
            text,
            flags=re.IGNORECASE,
        ):
            return "verification"

        return None

    def classify(self, question: str) -> Intent:
        """
        Identify the user's intent.

        Returns:
            verification, explanation, or both.
        """

        if not question or not question.strip():
            raise ValueError("Question cannot be empty.")

        deterministic_intent = self._classify_deterministically(
            question
        )

        if deterministic_intent is not None:
            logger.info(
                "Question classified deterministically: %s",
                deterministic_intent,
            )
            return deterministic_intent

        prompt = f"""
You are an intent classification system for VeriGenAI.

Classify the user's request into exactly one category.

CATEGORIES:

1. verification
The user wants to check a factual statement, obtain a factual
answer, or determine whether information is true or accurate.

2. explanation
The user wants to learn or understand a topic, concept,
process, reason, or general subject. The user is not asking
for a fact-check.

3. both
The user explicitly wants factual verification and an
explanation, reasoning, or supporting details.

IMPORTANT RULES:

- A factual statement is verification, not explanation.
- Questions asking who, when, where, or which are factual
  information requests and should be verification.
- Questions asking whether something is true are verification.
- Requests beginning with explain, describe, or teach me
  are generally explanation.
- Requests that explicitly ask to verify something and
  explain why should be both.
- Do not classify based on one keyword alone.
- Return only valid JSON.

EXPECTED FORMAT:
{{"intent": "verification"}}

USER QUESTION:
{question}
"""

        try:
            response = requests.post(
                OLLAMA_URL,
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {
                        "temperature": 0,
                        "num_predict": 100,
                    },
                },
                timeout=REQUEST_TIMEOUT,
            )

            response.raise_for_status()

            result = response.json()
            generated_text = result.get("response", "")

            parsed_result = json.loads(generated_text)
            intent = parsed_result.get("intent")

            valid_intents = {
                "verification",
                "explanation",
                "both",
            }

            if intent not in valid_intents:
                raise ValueError(
                    f"Invalid intent returned: {intent}"
                )

            logger.info(
                "Question classified with Ollama intent: %s",
                intent,
            )

            return intent

        except requests.RequestException:
            logger.exception(
                "Ollama intent classification request failed"
            )
            raise RuntimeError(
                "Unable to classify question. Check Ollama."
            )

        except (
            json.JSONDecodeError,
            ValueError,
            TypeError,
            AttributeError,
        ):
            logger.exception(
                "Invalid intent classification response"
            )

            # Conservative fallback: do not skip verification.
            return "both"


def classify_intent(question: str) -> Intent:
    classifier = IntentClassifier()
    return classifier.classify(question)
