"""Authentication API routes"""

from __future__ import annotations

import logging

from typing import Any, Dict, Optional

from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    HTTPException,
    Response,
    status,
)

from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.services import auth_service
from app.services.session_store import (
    SESSION_COOKIE,
    create_session,
    delete_session,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1",
    tags=["auth"],
)

COOKIE_MAX_AGE = 60 * 60 * 24 * 7  # 7 days in seconds


# ─────────────────────────────────────────────
# REQUEST SCHEMAS
# ─────────────────────────────────────────────
class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(
        ...,
        min_length=6,
        max_length=128,
    )


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(
        ...,
        min_length=1,
        max_length=128,
    )


# ─────────────────────────────────────────────
# HELPER
# ─────────────────────────────────────────────
def _set_session_cookie(
    response: Response,
    token: str,
) -> None:
    """Set HttpOnly session cookie on the response."""

    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        httponly=True,      # JS cannot read (XSS protection)
        samesite="lax",
        max_age=COOKIE_MAX_AGE,
        secure=False,       # Set True in production with HTTPS
    )


# ─────────────────────────────────────────────
# SIGNUP
# ─────────────────────────────────────────────
@router.post(
    "/signup",
    status_code=status.HTTP_201_CREATED,
)
def signup(
    payload: SignupRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:

    try:

        if auth_service.get_user_by_email(db, payload.email):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        user = auth_service.create_user(
            db,
            payload.email,
            payload.password,
        )

        # Auto-login after signup — no need for a second /login call
        token = create_session(user.id)
        _set_session_cookie(response, token)

        logger.info(f"New user signed up: {user.email}")

        return {
            "user_id": user.id,
            "email": user.email,
            "message": "Account created successfully.",
        }

    except HTTPException:
        raise

    except Exception as e:

        logger.error(f"Signup error: {e}")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create account.",
        )


# ─────────────────────────────────────────────
# LOGIN
# ─────────────────────────────────────────────
@router.post("/login")
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:

    try:

        user = auth_service.authenticate_user(
            db,
            payload.email,
            payload.password,
        )

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        token = create_session(user.id)
        _set_session_cookie(response, token)

        logger.info(f"User logged in: {user.email}")

        return {
            "user_id": user.id,
            "email": user.email,
            "message": "Logged in successfully.",
        }

    except HTTPException:
        raise

    except Exception as e:

        logger.error(f"Login error: {e}")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to log in.",
        )


# ─────────────────────────────────────────────
# LOGOUT
# ─────────────────────────────────────────────
@router.post("/logout")
def logout(
    response: Response,
    verigen_session: Optional[str] = Cookie(
        default=None,
        alias=SESSION_COOKIE,
    ),
) -> Dict[str, Any]:

    if verigen_session:
        delete_session(verigen_session)

    response.delete_cookie(SESSION_COOKIE)

    logger.info("User logged out")

    return {
        "message": "Logged out successfully.",
    }


# ─────────────────────────────────────────────
# ME — get current logged-in user
# ─────────────────────────────────────────────
@router.get("/me")
def me(
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:

    return current_user.to_dict()