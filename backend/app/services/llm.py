
import logging
import requests
import json
from typing import Optional

logger = logging.getLogger(__name__)

# ── CONFIGURATION ─────────────────────────────────────────────────────────────

DEFAULT_MODEL = "llama3.2:latest"
REQUEST_TIMEOUT = 120
MAX_QUESTION_LENGTH = 1000
MAX_CONTEXT_LENGTH = 10000
MAX_ANSWER_LENGTH = 3000


class LLMService:
    """Service for interacting with Ollama LLM API."""

    def __init__(
        self,
        base_url: str = "http://localhost:11434",
        model: str = DEFAULT_MODEL
    ):
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.generate_endpoint = f"{self.base_url}/api/generate"
        self.timeout = REQUEST_TIMEOUT

    def _build_prompt(
        self,
        question: str,
        context: Optional[str] = None
    ) -> str:
        """
        Build an evidence-grounded prompt.

        When evidence is supplied, the model must not fill evidence gaps
        using its own knowledge.
        """

        if context and context.strip():

            context = context[:MAX_CONTEXT_LENGTH]

            return f"""You are VeriGenAI, an evidence-based fact verification assistant.

Your task is to answer the user's question using ONLY the evidence provided below.

STRICT RULES:
1. Treat the supplied evidence as your only factual source.
2. Do not use your general knowledge to fill missing information.
3. Do not invent facts, statistics, dates, names, or explanations.
4. Do not invent source numbers, citations, URLs, or references.
5. If the evidence does not adequately answer the question, explicitly say that the available evidence is insufficient.
6. If sources disagree, clearly explain the disagreement.
7. Distinguish established facts from interpretations.
8. Answer clearly and directly.
9. Do not claim something is verified merely because it appears in the supplied evidence.

SUPPLIED EVIDENCE:
{context}

USER QUESTION:
{question}

Write a concise answer based only on the supplied evidence.

ANSWER:"""

        return f"""You are VeriGenAI, a helpful AI assistant.

Answer the user's question clearly, accurately, and concisely using your general knowledge.

RULES:
1. Do not invent sources, URLs, citations, or references.
2. Do not fabricate statistics, dates, or factual details.
3. If you are uncertain, clearly acknowledge the uncertainty.
4. Keep the answer relevant to the question.

USER QUESTION:
{question}

ANSWER:"""

    def generate(
        self,
        prompt: str,
        context: Optional[str] = None
    ) -> str:
        """Generate a response using Ollama."""

        # ── INPUT VALIDATION ────────────────────────────────────────────────

        if not isinstance(prompt, str) or not prompt.strip():
            raise RuntimeError("Invalid question input.")

        if len(prompt) > MAX_QUESTION_LENGTH:
            raise RuntimeError("Question exceeds the maximum allowed length.")

        if context is not None and not isinstance(context, str):
            raise RuntimeError("Invalid context input.")

        # ── PROMPT BUILDING ─────────────────────────────────────────────────

        full_prompt = self._build_prompt(
            question=prompt.strip(),
            context=context
        )

        logger.info(
            "[LLM] Sending request to Ollama (%s)",
            self.model
        )

        # ── API CALL ────────────────────────────────────────────────────────

        try:
            response = requests.post(
                self.generate_endpoint,
                json={
                    "model": self.model,
                    "prompt": full_prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0.1,
                        "num_predict": 256,
                    },
                },
                timeout=self.timeout
            )

            response.raise_for_status()

        except requests.exceptions.ConnectionError:
            logger.error("[LLM] Cannot connect to Ollama.")
            raise RuntimeError(
                "Cannot connect to Ollama. Is it running?"
            )

        except requests.exceptions.Timeout:
            logger.error("[LLM] Ollama request timed out.")
            raise RuntimeError("Ollama request timed out.")

        except requests.exceptions.RequestException as e:
            logger.exception("[LLM] Ollama API request failed.")
            raise RuntimeError(f"Ollama API error: {str(e)}")

        # ── RESPONSE PARSING ────────────────────────────────────────────────

        try:
            data = response.json()
        except (json.JSONDecodeError, ValueError):
            raise RuntimeError("Invalid JSON response from Ollama.")

        answer = data.get("response", "").strip()

        if not answer:
            raise RuntimeError("Empty response from Ollama.")

        # ── OUTPUT LIMIT ────────────────────────────────────────────────────

        if len(answer) > MAX_ANSWER_LENGTH:
            answer = answer[:MAX_ANSWER_LENGTH].rsplit(" ", 1)[0]

        logger.info(
            "[LLM] Response received successfully. Characters: %d",
            len(answer)
        )

        return answer

    def check_connection(self) -> bool:
        """Check whether Ollama is running."""

        try:
            response = requests.get(
                f"{self.base_url}/api/tags",
                timeout=5
            )

            return response.status_code == 200

        except requests.exceptions.RequestException as e:
            logger.warning(
                "[LLM] Ollama connection check failed: %s",
                e
            )
            return False


# ── GLOBAL INSTANCE (SINGLETON) ──────────────────────────────────────────────

_llm_service = None


def get_llm_service(model: str = DEFAULT_MODEL) -> LLMService:
    global _llm_service

    if _llm_service is None:
        _llm_service = LLMService(model=model)

    return _llm_service


# ── BACKWARD COMPATIBILITY ───────────────────────────────────────────────────

def generate_answer(
    question: str,
    context: Optional[str] = None
) -> str:
    """
    Backward-compatible wrapper for existing function-based calls.
    """

    service = get_llm_service()

    return service.generate(
        question,
        context=context
    )
