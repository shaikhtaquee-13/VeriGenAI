# app/main.py

"""Main FastAPI application"""

from __future__ import annotations

import logging

from contextlib import asynccontextmanager

from fastapi import FastAPI

from fastapi.middleware.cors import (
    CORSMiddleware,
)

# ─────────────────────────────────────────────
# ROUTERS
# ─────────────────────────────────────────────
from app.routes.ask import (
    router as ask_router,
)

from app.routes.auth import (
    router as auth_router,
)

from app.routes.playground import (
    router as playground_router,
)

from app.routes.dashboard import (
    router as dashboard_router,
)

from app.routes.history import (
    router as history_router,
)

# ─────────────────────────────────────────────
# SERVICES
# ─────────────────────────────────────────────
from app.services.rag import (
    get_rag_system,
)

# ─────────────────────────────────────────────
# DATABASE
# ─────────────────────────────────────────────
from app.db.database import (
    init_db,
)

# ─────────────────────────────────────────────
# UTILITIES
# ─────────────────────────────────────────────
from app.utils.logging_config import (
    setup_logging,
)

from app.utils.exceptions import (
    setup_error_handlers,
)

# ─────────────────────────────────────────────
# LOGGING CONFIG
# ─────────────────────────────────────────────
setup_logging(
    log_level="INFO"
)

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────
# APPLICATION LIFESPAN
# ─────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):

    logger.info(
        "Starting VeriGen AI backend..."
    )

    # ─────────────────────────
    # DATABASE INITIALIZATION
    # ─────────────────────────
    try:

        logger.info(
            "Initializing database..."
        )

        init_db()

        logger.info(
            "Database initialized successfully"
        )

    except Exception as e:

        logger.exception(
            f"Database initialization failed: {e}"
        )

    # ─────────────────────────
    # RAG INITIALIZATION
    # ─────────────────────────
    try:

        rag_system = get_rag_system()

        if not rag_system.is_initialized():

            logger.info(
                "Initializing RAG system..."
            )

            rag_system.initialize()

            logger.info(
                "RAG system initialized successfully"
            )

        else:

            logger.info(
                "RAG system already initialized"
            )

    except Exception as e:

        logger.warning(
            f"RAG initialization failed: {e}"
        )

    logger.info(
        "VeriGen AI backend started successfully"
    )

    yield

    # ─────────────────────────
    # SHUTDOWN EVENTS
    # ─────────────────────────
    logger.info(
        "Shutting down VeriGen AI backend..."
    )

    logger.info(
        "Cleanup completed"
    )


# ─────────────────────────────────────────────
# FASTAPI APP
# ─────────────────────────────────────────────
app = FastAPI(
    title="VeriGen AI",

    description=(
        "Hallucination Detection "
        "& Verification Platform"
    ),

    version="1.0.0",

    lifespan=lifespan,
)


# ─────────────────────────────────────────────
# CORS MIDDLEWARE
# ✅ FIX: allow_origins="*" breaks cookies.
# Must list explicit origins when
# allow_credentials=True is set.
# ─────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:3000",    # Next.js dev
        "http://127.0.0.1:3000",   # Next.js alt
    ],

    allow_credentials=True,        # required for session cookies

    allow_methods=[
        "*"
    ],

    allow_headers=[
        "*"
    ],
)


# ─────────────────────────────────────────────
# ERROR HANDLERS
# ─────────────────────────────────────────────
setup_error_handlers(app)


# ─────────────────────────────────────────────
# API ROUTES
# ─────────────────────────────────────────────
app.include_router(
    ask_router
)

app.include_router(
    auth_router
)

app.include_router(
    playground_router
)

app.include_router(
    dashboard_router
)

app.include_router(
    history_router
)

logger.info(
    "All API routes loaded successfully"
)


# ─────────────────────────────────────────────
# ROOT ENDPOINT
# ─────────────────────────────────────────────
@app.get("/")
async def root():

    return {
        "message":
            "VeriGen AI Backend Running",

        "version":
            "1.0.0",

        "docs":
            "/docs",

        "health":
            "/health",

        "api_prefix":
            "/api/v1",

        "features": [
            "LLM Verification",
            "Claim Detection",
            "Confidence Scoring",
            "RAG Retrieval",
            "Analytics Dashboard",
            "History Tracking",
            "Playground Testing",
        ],
    }


# ─────────────────────────────────────────────
# HEALTH CHECK
# ─────────────────────────────────────────────
@app.get("/health")
async def health():

    rag_ready = False

    try:

        rag_ready = (
            get_rag_system()
            .is_initialized()
        )

    except Exception:

        rag_ready = False

    return {
        "status":
            "healthy",

        "service":
            "VeriGen AI Backend",

        "version":
            "1.0.0",

        "rag_initialized":
            rag_ready,
    }


# ─────────────────────────────────────────────
# STARTUP CONFIRMATION
# ─────────────────────────────────────────────
logger.info(
    "FastAPI application configured successfully"
)