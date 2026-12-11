import logging
import logging.handlers
import os
from datetime import datetime


def setup_logging(
    log_level: str = "INFO",
    log_file: str = None,
    log_dir: str = "logs"
) -> None:

    # ── LOG LEVEL ────────────────────────────────────────────────────────────
    level = getattr(logging, log_level.upper(), logging.INFO)

    # Default log file name
    log_file = log_file or f"verigen_{datetime.now().date()}.log"

    # Create logs directory if needed
    if log_file and not os.path.exists(log_dir):
        os.makedirs(log_dir, exist_ok=True)

    root_logger = logging.getLogger()
    root_logger.setLevel(level)

    # Remove existing handlers to prevent duplicates on reload
    for handler in root_logger.handlers[:]:
        root_logger.removeHandler(handler)

    # ── CONTEXT FILTER ───────────────────────────────────────────────────────
    context_filter = LogContextFilter()
    root_logger.addFilter(context_filter)

    # ── FORMATTER ────────────────────────────────────────────────────────────
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    # ── CONSOLE HANDLER ──────────────────────────────────────────────────────
    console_handler = logging.StreamHandler()
    console_handler.setLevel(level)
    console_handler.setFormatter(formatter)
    root_logger.addHandler(console_handler)

    # ── FILE HANDLER ─────────────────────────────────────────────────────────
    if log_file:
        log_path = os.path.join(log_dir, log_file)

        file_handler = logging.handlers.RotatingFileHandler(
            log_path,
            maxBytes=10 * 1024 * 1024,  # 10 MB per file
            backupCount=5               # keep last 5 rotated files
        )

        file_handler.setLevel(level)
        file_handler.setFormatter(formatter)
        root_logger.addHandler(file_handler)

    # ── THIRD-PARTY LOG LEVELS ───────────────────────────────────────────────
    logging.getLogger("uvicorn").setLevel(logging.INFO)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("fastapi").setLevel(logging.INFO)
    logging.getLogger("sentence_transformers").setLevel(logging.WARNING)
    logging.getLogger("faiss").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)


# ── CONTEXT FILTER ───────────────────────────────────────────────────────────
class LogContextFilter(logging.Filter):

    def __init__(self):
        super().__init__()
        self.request_id = None

    def filter(self, record):
        record.request_id = self.request_id or "N/A"
        return True


# ── SAFE LOGGING HELPERS ─────────────────────────────────────────────────────
def log_request(
    logger: logging.Logger,
    method: str,
    path: str,
    **kwargs,
):
    logger.info(
        f"{method} {path}",
        extra={"context": kwargs},
    )


def log_response(
    logger: logging.Logger,
    method: str,
    path: str,
    status_code: int,
    duration_ms: float,
    **kwargs,
):
    msg = f"{method} {path} {status_code} ({duration_ms:.0f}ms)"

    if status_code >= 400:
        logger.warning(msg, extra={"context": kwargs})
    else:
        logger.info(msg, extra={"context": kwargs})


def log_error(
    logger: logging.Logger,
    error: Exception,
    context: dict = None,
    **kwargs,
):
    logger.error(
        f"Error: {str(error)}",
        exc_info=True,
        extra={"context": {**(context or {}), **kwargs}},
    )


# ── PRE-CONFIGURED LOGGERS ───────────────────────────────────────────────────
llm_logger      = get_logger("app.services.llm")
rag_logger      = get_logger("app.services.rag")
verifier_logger = get_logger("app.services.verifier")
scorer_logger   = get_logger("app.services.scorer")
api_logger      = get_logger("app.routes.ask")
init_logger     = get_logger("app.init")