"""
exceptions.py – Custom exception classes and FastAPI error handlers
for VeriGen AI backend.
"""
from fastapi import FastAPI
from typing import Optional
import logging

logger = logging.getLogger(__name__)


# ── BASE EXCEPTION ───────────────────────────────────────────────────────────
class VeriGenException(Exception):
    """Base exception class for VeriGen AI"""

    def __init__(self, message: str, status_code: int = 500, details: Optional[dict] = None):
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        super().__init__(self.message)


# ── LLM EXCEPTIONS ───────────────────────────────────────────────────────────
class LLMException(VeriGenException):
    """Exception raised when LLM service fails"""

    def __init__(self, message: str, details: Optional[dict] = None):
        super().__init__(
            message=message,
            status_code=503,
            details=details
        )
        logger.error(f"LLM Exception: {message} | details={details}")


class LLMConnectionError(LLMException):
    """Exception raised when unable to connect to Ollama"""

    def __init__(self, base_url: str, error: str):
        message = f"Failed to connect to Ollama at {base_url}: {error}"
        super().__init__(message, details={"base_url": base_url, "error": error})


class LLMTimeoutError(LLMException):
    """Exception raised when LLM request times out"""

    def __init__(self, timeout_seconds: int):
        message = f"LLM request timed out after {timeout_seconds} seconds"
        super().__init__(message, details={"timeout": timeout_seconds})


class LLMGenerationError(LLMException):
    """Exception raised when LLM generation fails"""

    def __init__(self, error: str):
        message = f"Error during LLM generation: {error}"
        super().__init__(message, details={"error": error})


# ── RAG EXCEPTIONS ───────────────────────────────────────────────────────────
class RAGException(VeriGenException):
    """Exception raised when RAG system fails"""

    def __init__(self, message: str, details: Optional[dict] = None):
        super().__init__(
            message=message,
            status_code=500,
            details=details
        )
        logger.error(f"RAG Exception: {message} | details={details}")


class RAGInitializationError(RAGException):
    """Exception raised when RAG system fails to initialize"""

    def __init__(self, error: str):
        message = f"Failed to initialize RAG system: {error}"
        super().__init__(message, details={"error": error})


class EmbeddingError(RAGException):
    """Exception raised when embedding generation fails"""

    def __init__(self, error: str):
        message = f"Failed to generate embeddings: {error}"
        super().__init__(message, details={"error": error})


# ── VERIFICATION EXCEPTIONS ──────────────────────────────────────────────────
class VerificationException(VeriGenException):
    """Exception raised during claim verification"""

    def __init__(self, message: str, details: Optional[dict] = None):
        super().__init__(
            message=message,
            status_code=500,
            details=details
        )
        logger.error(f"Verification Exception: {message} | details={details}")


# ── VALIDATION EXCEPTIONS ────────────────────────────────────────────────────
class ValidationException(VeriGenException):
    """Exception raised for invalid input"""

    def __init__(self, field: str, error: str):
        message = f"Validation error in '{field}': {error}"
        super().__init__(
            message=message,
            status_code=422,
            details={"field": field, "error": error}
        )
        logger.warning(f"Validation Exception: {message}")


# ── EXCEPTION HANDLER LOGIC ──────────────────────────────────────────────────
def handle_exception(exc: Exception) -> dict:
    """
    Convert exception to API-friendly JSON response.
    """
    if isinstance(exc, VeriGenException):
        return {
            "status": "error",
            "error_type": exc.__class__.__name__,
            "message": exc.message,
            "details": exc.details or {}
        }
    else:
        logger.error(f"Unexpected exception: {exc}", exc_info=True)

        return {
            "status": "error",
            "error_type": "InternalServerError",
            "message": "An unexpected error occurred",
            "details": {}   # Do NOT leak internal error details
        }


# ── FASTAPI INTEGRATION ──────────────────────────────────────────────────────
def setup_error_handlers(app: "FastAPI"):
    """
    Register global exception handlers with FastAPI.
    """
    from fastapi import Request
    from fastapi.responses import JSONResponse

    @app.exception_handler(VeriGenException)
    async def verigen_exception_handler(request: Request, exc: VeriGenException):
        return JSONResponse(
            status_code=exc.status_code,
            content=handle_exception(exc)
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        return JSONResponse(
            status_code=500,
            content=handle_exception(exc)
        )