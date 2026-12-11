
import json
import logging
import os
import re
from typing import Any, Dict, List, Literal, Optional

import requests

from app.models.schemas import Claim, Evidence
from app.utils.helpers import split_into_sentences

logger = logging.getLogger(__name__)


# ── CONFIGURATION ─────────────────────────────────────────────────────────────

OLLAMA_URL = os.getenv(
    "OLLAMA_URL",
    "http://localhost:11434/api/generate"
)

DEFAULT_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:latest")

REQUEST_TIMEOUT = 90

MAX_EVIDENCE_ITEMS = 5
MAX_EVIDENCE_LENGTH = 1500
MAX_EVIDENCE_DISPLAY_LENGTH = 1500

Status = Literal["verified", "weak", "unverified"]
Verdict = Literal["supported", "contradicted", "mixed", "insufficient"]
Stance = Literal["supports", "contradicts", "unclear"]


class VerifierService:
    """
    Evaluates factual claims against retrieved evidence.

    Principles:
    - Semantic similarity is not proof.
    - Evidence must directly address the claim.
    - Compound claims require all important components to be addressed.
    - Missing information is classified as unclear.
    - Failed evaluations never produce verified claims.
    - Targeted deterministic rules handle known relationship patterns.
    """

    def __init__(self, model: str = DEFAULT_MODEL):
        self.model = model
        self.min_claim_length = 4

    # ── STEP 1: EXTRACT CLAIMS ─────────────────────────────────────────────────

    def extract_claims(self, answer: str) -> List[str]:
        """
        Legacy extraction method.

        The preferred extraction pipeline is claim_extractor.py,
        which extracts claims from the original user input.
        """

        if not answer or not answer.strip():
            return []

        try:
            sentences = split_into_sentences(answer)
            claims = []

            for sentence in sentences:
                sentence = sentence.strip()

                if not sentence:
                    continue

                if self._is_noise(sentence):
                    continue

                if re.match(r"^\d+[\.\)]?$", sentence):
                    continue

                if len(sentence.split()) < self.min_claim_length:
                    continue

                claims.append(sentence)

            logger.info("Extracted %d claims", len(claims))
            return claims

        except Exception:
            logger.exception("Claim extraction failed")
            return []

    # ── STEP 2: NORMALIZE EVIDENCE ────────────────────────────────────────────

    def _normalize_evidence(
        self,
        context_docs: List[Any]
    ) -> List[Dict[str, Any]]:

        normalized = []

        for item in context_docs or []:

            try:
                if isinstance(item, str):
                    content = item
                    metadata = {}
                    relevance = 0.0

                elif isinstance(item, dict):
                    metadata = item

                    content = (
                        item.get("content")
                        or item.get("excerpt")
                        or item.get("text")
                        or ""
                    )

                    relevance = (
                        item.get("relevance")
                        if item.get("relevance") is not None
                        else item.get(
                            "score",
                            item.get("similarity", 0.0)
                        )
                    )

                elif isinstance(item, (tuple, list)) and item:
                    content = item[0]
                    metadata = {}

                    relevance = (
                        item[1]
                        if len(item) > 1
                        else 0.0
                    )

                else:
                    continue

                if not isinstance(content, str) or not content.strip():
                    continue

                try:
                    relevance = float(relevance)
                except (TypeError, ValueError):
                    relevance = 0.0

                # Keep relevance within the Evidence schema's 0–1 range.
                if not 0.0 <= relevance <= 1.0:
                    relevance = (
                        max(0.0, min(1.0, relevance))
                        if relevance == relevance
                        else 0.0
                    )

                # Preserve the evidence origin when available.
                source_type = metadata.get("source_type")

                if source_type not in {"local", "web"}:
                    source_type = None

                normalized.append({
                    "content": content.strip(),
                    "title": (
                        metadata.get("title")
                        or metadata.get("source_title")
                    ),
                    "url": (
                        metadata.get("url")
                        or metadata.get("source_url")
                    ),
                    "publisher": metadata.get("publisher"),
                    "published_at": metadata.get("published_at"),
                    "relevance": relevance,
                    "source_type": source_type
                })

            except Exception:
                logger.warning("Skipping invalid evidence item")

        return normalized

    # ── STEP 3: SELECT EVIDENCE ────────────────────────────────────────────────

    def _select_evidence(
        self,
        evidence_docs: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:

        if not evidence_docs:
            return []

        ranked_evidence = sorted(
            evidence_docs,
            key=lambda item: item.get("relevance", 0.0),
            reverse=True
        )

        selected = ranked_evidence[:MAX_EVIDENCE_ITEMS]

        selected = [
            {
                **item,
                "content": item["content"][:MAX_EVIDENCE_LENGTH]
            }
            for item in selected
        ]

        logger.info(
            "Selected %d of %d evidence passages for evaluation",
            len(selected),
            len(evidence_docs)
        )

        return selected

    # ── STEP 4: TEXT NORMALIZATION ────────────────────────────────────────────

    def _clean_text(self, text: str) -> str:
        """Normalize text for targeted rule matching."""

        text = text.lower()
        text = text.replace("carbon dioxide", "co2")
        text = text.replace("carbon-dioxide", "co2")
        text = text.replace("oxygen", "o2")

        text = re.sub(r"[^a-z0-9\s]", " ", text)
        text = re.sub(r"\s+", " ", text)

        return text.strip()

    # ── STEP 5: DETERMINISTIC EVIDENCE RULES ───────────────────────────────────

    def _rule_based_stance(
        self,
        claim_text: str,
        evidence_text: str
    ) -> Optional[Stance]:
        """
        Apply narrow, explicit rules for known relationship patterns.

        Returns:
            supports / contradicts / unclear when a rule applies.
            None when the LLM should evaluate the passage.

        These rules are targeted safeguards, not a general-purpose
        replacement for semantic evidence evaluation.
        """

        claim = self._clean_text(claim_text)
        evidence = self._clean_text(evidence_text)

        # ── RULE A: PHOTOSYNTHESIS GAS EXCHANGE ────────────────────────────────

        photosynthesis_claim = (
            "photosynthesis" in claim
            and "plant" in claim
            and bool(re.search(r"\b(absorb|take in|consume)\b", claim))
            and "co2" in claim
            and bool(re.search(r"\b(release|emit|produce)\b", claim))
            and "o2" in claim
        )

        if photosynthesis_claim:

            # Detect the opposite photosynthesis relationship:
            # Plants take in CO2 and release O2.

            takes_in_co2 = bool(re.search(
                r"\b(absorb|absorbs|absorbed|take in|takes in|"
                r"took in|consume|consumes|consumed)\b.{0,80}\bco2\b",
                evidence
            ))

            releases_o2 = bool(re.search(
                r"\b(release|releases|released|produce|produces|"
                r"produced|emit|emits|emitted)\b.{0,80}\bo2\b",
                evidence
            ))

            photosynthesis_mentioned = (
                "photosynthesis" in evidence
                or "photosynthetic" in evidence
            )

            if (
                takes_in_co2
                and releases_o2
                and photosynthesis_mentioned
            ):
                return "contradicts"

            # Special safeguard:
            # A passage may say oxygen is released during photosynthesis
            # and separately mention conditional CO2 release.
            #
            # That does not establish that CO2 is released during
            # photosynthesis.

            conditional_co2_release = bool(re.search(
                r"\b(also|sometimes|may|can|depending|varies|"
                r"varies with|under certain conditions)\b.{0,100}"
                r"\b(release|releases|released|emit|emits)\b"
                r".{0,60}\bco2\b",
                evidence
            ))

            oxygen_during_photosynthesis = bool(re.search(
                r"\b(release|releases|released|produce|produces|"
                r"produced)\b.{0,80}\bo2\b",
                evidence
            )) and photosynthesis_mentioned

            if (
                conditional_co2_release
                and oxygen_during_photosynthesis
            ):
                return "unclear"

        # ── RULE B: SUN AND EARTH ORBIT ────────────────────────────────────────

        sun_earth_claim = (
            bool(re.search(r"\bsun\b", claim))
            and bool(re.search(r"\bearth\b", claim))
            and bool(re.search(
                r"\b(revolve|revolves|revolving|orbit|orbits|orbiting)\b",
                claim
            ))
            and bool(re.search(
                r"\baround\s+(the\s+)?earth\b",
                claim
            ))
        )

        if sun_earth_claim:

            # A reference-frame explanation must not be treated as
            # a straightforward contradiction.

            reference_frame_phrases = [
                "frame of reference",
                "reference frame",
                "from the perspective",
                "relative perspective",
                "depending on the reference",
                "can be described as",
                "relative to earth",
                "relative to the earth"
            ]

            if any(
                phrase in evidence
                for phrase in reference_frame_phrases
            ):
                return "unclear"

            # Evidence explicitly stating that Earth revolves around
            # the Sun contradicts the tested claim.

            earth_orbits_sun = bool(re.search(
                r"\b(earth|the earth)\b.{0,100}"
                r"\b(revolve|revolves|revolving|orbit|orbits|orbiting)\b"
                r".{0,100}\b(sun|the sun)\b",
                evidence
            ))

            if earth_orbits_sun:
                return "contradicts"

        return None

    # ── STEP 6: BUILD EVALUATION PROMPT ────────────────────────────────────────

    def _build_evaluation_prompt(
        self,
        claim_text: str,
        evidence_payload: List[Dict[str, Any]]
    ) -> str:

        return f"""
You are a strict factual evidence evaluation system.

Compare ONE factual claim against each supplied evidence passage
independently.

Evaluate what the passage actually establishes, not merely what
it discusses.

IMPORTANT RULES:

1. Use only the supplied claim and evidence passage.
2. Do not use outside knowledge.
3. Do not treat topical similarity as proof.
4. Compare subject, action, object, direction and conditions.
5. Pay special attention to reversed relationships.

6. SUPPORTS:
A passage supports a claim only when it directly establishes
the complete claim.

7. CONTRADICTS:
A passage contradicts a claim when it establishes an incompatible
fact or explicitly states the opposite relationship.

8. UNCLEAR:
Use unclear when a passage:
- Discusses the same topic without establishing the claim.
- Supports only one part of a compound claim.
- Does not mention an important part of the claim.
- Mentions an event but does not establish its timing or conditions.
- Provides insufficient information to decide.

9. For compound claims, every important component must be supported
before classifying the complete claim as supports.

10. Do not combine unrelated statements to create a relationship
that the passage does not establish.

11. Do not infer that something happens during a particular process
unless the passage establishes that connection.

12. Never reverse the subject, object or direction of an action.

13. Do not invent missing information.

EXAMPLES:

Claim:
"Plants absorb oxygen and release carbon dioxide during photosynthesis."

Evidence:
"During photosynthesis, plants take in carbon dioxide and release oxygen."

Correct stance: contradicts

Evidence:
"Plants release oxygen during photosynthesis. They may also release
carbon dioxide depending on environmental conditions."

Correct stance: unclear

Reason:
The passage establishes oxygen release during photosynthesis but
does not establish carbon dioxide release during that process.

Evidence:
"Photosynthesis takes place in chloroplasts."

Correct stance: unclear

Claim:
"The Sun revolves around the Earth."

Evidence:
"Earth revolves around the Sun."

Correct stance: contradicts

Evidence:
"From the frame of reference of Earth, the Sun can be described
as revolving around Earth."

Correct stance: unclear

Now evaluate the supplied evidence.

CLAIM:
{claim_text}

EVIDENCE:
{json.dumps(evidence_payload, ensure_ascii=False)}

Return ONLY valid JSON in this structure:

{{
    "evaluations": [
        {{
            "id": 0,
            "stance": "supports",
            "reason": "Short explanation based only on the passage."
        }}
    ]
}}

Allowed stance values:
- supports
- contradicts
- unclear

Requirements:
- Include one evaluation for every supplied evidence ID.
- Preserve the supplied evidence IDs.
- Do not create new evidence.
- Do not omit evidence.
- Keep reasons short.
- Do not include markdown or text outside JSON.
"""

    # ── STEP 7: PARSE MODEL RESPONSE ──────────────────────────────────────────

    def _parse_evaluations(
        self,
        generated_text: str,
        selected_evidence: List[Dict[str, Any]]
    ) -> Dict[int, Dict[str, str]]:

        if not generated_text:
            raise ValueError("Empty evaluation response")

        parsed = json.loads(generated_text)

        if not isinstance(parsed, dict):
            raise ValueError("Evaluation response must be a JSON object")

        evaluations = parsed.get("evaluations")

        if not isinstance(evaluations, list):
            raise ValueError("Missing evaluations list")

        expected_ids = set(range(len(selected_evidence)))
        evaluation_map = {}

        duplicate_ids = set()

        for evaluation in evaluations:

            if not isinstance(evaluation, dict):
                continue

            evidence_id = evaluation.get("id")
            stance = evaluation.get("stance")
            reason = evaluation.get("reason", "")

            if type(evidence_id) is not int:
                continue

            if evidence_id not in expected_ids:
                continue

            if stance not in {"supports", "contradicts", "unclear"}:
                continue

            if evidence_id in evaluation_map:
                duplicate_ids.add(evidence_id)
                continue

            evaluation_map[evidence_id] = {
                "stance": stance,
                "reason": (
                    reason.strip()
                    if isinstance(reason, str)
                    else ""
                )
            }

        # A duplicated ID is ambiguous. Do not trust either evaluation.
        for evidence_id in duplicate_ids:
            evaluation_map.pop(evidence_id, None)

        return evaluation_map

    # ── STEP 8: EVALUATE EVIDENCE ─────────────────────────────────────────────

    def _evaluate_evidence(
        self,
        claim_text: str,
        evidence_docs: List[Dict[str, Any]]
    ) -> List[Evidence]:

        if not evidence_docs:
            return []

        selected_evidence = self._select_evidence(evidence_docs)

        if not selected_evidence:
            return []

        evaluation_map = {}
        unresolved = []

        # First apply targeted deterministic rules.
        for original_id, item in enumerate(selected_evidence):

            stance = self._rule_based_stance(
                claim_text,
                item["content"]
            )

            if stance is None:
                unresolved.append(original_id)
            else:
                evaluation_map[original_id] = {
                    "stance": stance,
                    "reason": "Matched a targeted evidence rule."
                }

                logger.info(
                    "Evidence %d classified by deterministic rule: %s",
                    original_id,
                    stance
                )

        # Send only unresolved evidence to Ollama.
        if unresolved:

            evidence_payload = [
                {
                    "id": local_id,
                    "text": selected_evidence[original_id]["content"]
                }
                for local_id, original_id in enumerate(unresolved)
            ]

            local_evidence = [
                selected_evidence[original_id]
                for original_id in unresolved
            ]

            prompt = self._build_evaluation_prompt(
                claim_text,
                evidence_payload
            )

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
                            "num_predict": 400
                        }
                    },
                    timeout=REQUEST_TIMEOUT
                )

                response.raise_for_status()

                generated_text = (
                    response.json()
                    .get("response", "")
                    .strip()
                )

                local_map = self._parse_evaluations(
                    generated_text,
                    local_evidence
                )

                # Map local Ollama IDs back to original evidence IDs.
                for local_id, original_id in enumerate(unresolved):

                    if local_id in local_map:
                        evaluation_map[original_id] = local_map[local_id]

            except (
                requests.RequestException,
                ValueError,
                TypeError,
                KeyError
            ):
                logger.exception("Evidence evaluation failed")

            except Exception:
                logger.exception("Unexpected evidence evaluation error")

        # Build results in the original evidence order.
        results = []

        for original_id, item in enumerate(selected_evidence):

            evaluation = evaluation_map.get(original_id)

            # Missing or invalid evaluations are always unclear.
            stance = (
                evaluation["stance"]
                if evaluation
                else "unclear"
            )

            if not evaluation:
                logger.warning(
                    "No valid evaluation for evidence ID %d",
                    original_id
                )

            results.append(
                Evidence(
                    text=item["content"][:MAX_EVIDENCE_DISPLAY_LENGTH],
                    source_title=item.get("title"),
                    source_url=item.get("url"),
                    publisher=item.get("publisher"),
                    published_at=item.get("published_at"),
                    relevance=item.get("relevance"),
                    source_type=item.get("source_type"),
                    stance=stance
                )
            )

            if evaluation and evaluation.get("reason"):
                logger.info(
                    "Evidence %d classified as %s: %s",
                    original_id,
                    stance,
                    evaluation["reason"]
                )

        return results

    # ── STEP 9: DETERMINE CLAIM VERDICT ───────────────────────────────────────

    def _determine_verdict(
        self,
        evidence: List[Evidence]
    ) -> Verdict:

        if not evidence:
            return "insufficient"

        supports = sum(
            item.stance == "supports"
            for item in evidence
        )

        contradicts = sum(
            item.stance == "contradicts"
            for item in evidence
        )

        unclear = sum(
            item.stance == "unclear"
            for item in evidence
        )

        if supports > 0 and contradicts > 0:
            return "mixed"

        if contradicts > 0:
            return "contradicted"

        if supports >= 2 and unclear == 0:
            return "supported"

        return "insufficient"

    # ── STEP 10: MAP VERDICT TO STATUS ─────────────────────────────────────────

    def _determine_status(self, verdict: Verdict) -> Status:

        if verdict == "supported":
            return "verified"

        if verdict == "mixed":
            return "weak"

        return "unverified"

    # ── STEP 11: VERIFY CLAIMS ─────────────────────────────────────────────────

    def verify_claims(
        self,
        claims: List[str],
        context_docs: List[Any]
    ) -> List[Claim]:

        if not claims:
            return []

        evidence_docs = self._normalize_evidence(context_docs)

        verified_claims = []

        for claim_text in claims:

            if not isinstance(claim_text, str):
                continue

            claim_text = claim_text.strip()

            if not claim_text:
                continue

            try:
                evidence = self._evaluate_evidence(
                    claim_text,
                    evidence_docs
                )

                verdict = self._determine_verdict(evidence)
                status = self._determine_status(verdict)

                verified_claims.append(
                    Claim(
                        text=claim_text,
                        status=status,
                        verdict=verdict,
                        evidence=evidence
                    )
                )

            except Exception:
                logger.exception(
                    "Failed to verify claim: %s",
                    claim_text
                )

                verified_claims.append(
                    Claim(
                        text=claim_text,
                        status="unverified",
                        verdict="insufficient",
                        evidence=[]
                    )
                )

        logger.info(
            "Evaluated %d claims",
            len(verified_claims)
        )

        return verified_claims

    # ── NOISE FILTER ──────────────────────────────────────────────────────────

    def _is_noise(self, sentence: str) -> bool:

        sentence_lower = sentence.lower()

        noise_patterns = [
            "i'm happy",
            "i am happy",
            "sure",
            "of course",
            "let me explain",
            "i can help",
            "i'm confident",
            "this answer",
        ]

        return any(
            pattern in sentence_lower
            for pattern in noise_patterns
        )


# ── BACKWARD COMPATIBILITY ────────────────────────────────────────────────────

def extract_and_verify_claims(answer: str) -> List[Claim]:
    """
    Retains the old function signature.

    Without supplied evidence, claims remain insufficient.
    Prefer calling verify_claims() with retrieved evidence.
    """

    service = VerifierService()

    claims = service.extract_claims(answer)

    return service.verify_claims(
        claims,
        context_docs=[]
    )
