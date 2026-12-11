
import logging
import re
from typing import List, Literal, Optional

Intent = Literal["verification", "explanation", "both"]

logger = logging.getLogger(__name__)


class ClaimExtractor:
    """
    Extracts propositions from the user's original input.

    Important:
    - Never extract claims from an AI-generated answer.
    - Never invent missing subjects or predicates.
    - Preserve the original wording of declarative claims.
    - Do not convert factual WH-questions into propositions.
    """

    PREDICATE_MARKERS = {
        "growing", "grow", "grows",
        "increase", "increases", "increasing",
        "decrease", "decreases", "decreasing",
        "rising", "rise", "rises",
        "falls", "fall", "falling",
        "responsible", "composed", "located",
        "used", "above", "below", "larger",
        "smaller", "higher", "lower", "populous",
        "round", "flat", "available", "possible",
        "true", "false", "caused", "produced",
        "developing", "connected", "made",
        "known", "survive", "revolve",
        "revolves", "revolved",
        "win", "wins", "won",
        "melt", "melts", "melted",
        "absorb", "absorbs", "absorbed",
        "release", "releases", "released",
        "consume", "consumes", "consumed",
        "contain", "contains", "contained",
        "consist", "consists",
        "form", "forms", "formed",
        "cause", "causes",
        "occur", "occurs", "occurred",
        "exist", "exists", "existed",
        "orbit", "orbits", "orbited",
        "rotate", "rotates", "rotated",
        "produce", "produces",
        "support", "supports",
        "contradict", "contradicts",
        "is", "are", "was", "were",
        "has", "have", "had",
        "does", "do", "did",
        "can", "could", "will", "would",
        "should", "may", "might",
    }

    FACTUAL_WH_START = re.compile(
        r"^(?:"
        r"who\b|when\b|where\b|which\b|whose\b|"
        r"what\s+(?:year|date|day|country|city|person|team|"
        r"company|organization|event|number|percentage|amount)\b|"
        r"how\s+(?:many|much|old|long)\b"
        r")",
        flags=re.IGNORECASE,
    )

    EXPLANATION_START = re.compile(
        r"^(?:"
        r"explain\b|describe\b|teach\s+me\b|"
        r"help\s+me\s+understand\b|"
        r"tell\s+me\s+about\b|"
        r"give\s+me\s+an?\s+overview\b"
        r")",
        flags=re.IGNORECASE,
    )

    def _clean_text(self, text: str) -> str:
        """
        Remove only a trailing explicit instruction that is not
        part of the proposition itself.
        """

        text = text.strip()

        text = re.sub(
            r"\s+Explain\s+(?:why|how)\s*\.?$",
            "",
            text,
            flags=re.IGNORECASE,
        )

        return text.strip()

    def _find_predicate_index(
        self,
        words: List[str],
    ) -> Optional[int]:

        for index in range(1, len(words)):
            word = words[index].lower().strip(".,!?;:")

            if word in self.PREDICATE_MARKERS:
                return index

        return None

    def _has_compound_predicate(
        self,
        proposition: str,
    ) -> bool:
        """
        Detect some common conjunctions joining independent predicates.

        If the structure is ambiguous, the extractor does not split
        or rewrite the original proposition.
        """

        pattern = (
            r"\band\s+"
            r"(?:(?:much|far|more|less|equally)\s+)*"
            r"(?:"
            r"larger|smaller|higher|lower|populous|"
            r"responsible|located|available|possible|"
            r"connected|increasing|decreasing|rising|"
            r"falling|growing|developing"
            r")\b"
        )

        return bool(
            re.search(
                pattern,
                proposition,
                flags=re.IGNORECASE,
            )
        )

    def _extract_yes_no_claim(
        self,
        text: str,
    ) -> Optional[List[str]]:
        """
        Convert supported yes/no questions into propositions.

        This is limited to structures where the conversion is
        reasonably safe. Other questions are left unextracted.
        """

        text = self._clean_text(text)

        if not text.endswith("?"):
            return None

        match = re.match(
            r"^(is|are|was|were)\s+(.+)\?$",
            text,
            flags=re.IGNORECASE,
        )

        if match:
            auxiliary = match.group(1).lower()
            proposition = match.group(2).strip()

            if self._has_compound_predicate(proposition):
                logger.warning(
                    "Compound question not converted: %s",
                    text,
                )
                return None

            words = proposition.split()
            predicate_index = self._find_predicate_index(words)

            if predicate_index is None:
                logger.warning(
                    "Could not identify predicate: %s",
                    text,
                )
                return None

            # Keep "not" attached to the predicate.
            if (
                predicate_index > 1
                and words[predicate_index - 1].lower() == "not"
            ):
                predicate_index -= 1

            subject = " ".join(words[:predicate_index])
            predicate = " ".join(words[predicate_index:])

            if not subject or not predicate:
                return None

            return [
                f"{subject} {auxiliary} {predicate}."
            ]

        match = re.match(
            r"^(can|could|will|would|should|may|might)\s+(.+)\?$",
            text,
            flags=re.IGNORECASE,
        )

        if match:
            auxiliary = match.group(1).lower()
            proposition = match.group(2).strip()

            words = proposition.split()
            predicate_index = self._find_predicate_index(words)

            if predicate_index is None:
                logger.warning(
                    "Could not safely identify modal predicate: %s",
                    text,
                )
                return None

            subject = " ".join(words[:predicate_index])
            predicate = " ".join(words[predicate_index:])

            if not subject or not predicate:
                return None

            return [
                f"{subject} {auxiliary} {predicate}."
            ]

        return None

    def _extract_declarative_claim(
        self,
        text: str,
    ) -> Optional[List[str]]:
        """
        Extract complete declarative sentences without paraphrasing.

        Accepts sentences with or without final punctuation.
        Compound sentences remain intact to avoid changing meaning.
        """

        text = text.strip()

        if not text or "?" in text:
            return None

        if self.EXPLANATION_START.match(text):
            return None

        if re.match(
            r"^(?:if|when|unless|although|because)\b",
            text,
            flags=re.IGNORECASE,
        ):
            return None

        sentences = re.split(
            r"(?<=[.!?])\s+",
            text,
        )

        claims = []

        for sentence in sentences:
            sentence = sentence.strip()

            if not sentence:
                return None

            if self.EXPLANATION_START.match(sentence):
                return None

            if re.match(
                r"^(?:if|when|unless|although|because)\b",
                sentence,
                flags=re.IGNORECASE,
            ):
                return None

            claims.append(sentence)

        return claims if claims else None

    def extract_claims(
        self,
        user_input: str,
        intent: Intent,
    ) -> List[str]:

        if not user_input or not user_input.strip():
            raise ValueError("User input cannot be empty.")

        if intent not in {
            "verification",
            "explanation",
            "both",
        }:
            raise ValueError("Invalid intent.")

        text = user_input.strip()

        # Explanation requests are not claims to verify.
        if intent == "explanation":
            return []

        # WH-questions need factual question answering, not claim
        # reconstruction. The ask route handles their web retrieval.
        if (
            text.endswith("?")
            and self.FACTUAL_WH_START.match(text)
        ):
            logger.info(
                "Factual WH-question left for question answering: %s",
                text,
            )
            return []

        question_claims = self._extract_yes_no_claim(text)

        if question_claims is not None:
            logger.info("Extracted yes/no question claim.")
            return question_claims

        declarative_claims = self._extract_declarative_claim(text)

        if declarative_claims is not None:
            logger.info("Extracted declarative claims.")
            return declarative_claims

        logger.warning(
            "Could not safely extract claim: %s",
            user_input,
        )

        return []


def extract_claims(
    user_input: str,
    intent: Intent,
) -> List[str]:
    return ClaimExtractor().extract_claims(
        user_input,
        intent,
    )
