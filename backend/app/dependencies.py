"""
dependencies.py – Shared FastAPI dependencies.

get_current_user() is the single source of truth for auth.
Import and Depends() it in every protected route.
"""

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional

from app.db.database import get_db
from app.models.user import User
from app.services.session_store import SESSION_COOKIE, get_user_id as _lookup


def get_current_user(
    verigen_session: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> User:
    """
    Read the session cookie, look up the user_id, load the User row.
    Raises 401 if the cookie is missing or invalid.
    """
    if not verigen_session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Please log in.",
        )

    user_id = _lookup(verigen_session)
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalid. Please log in again.",
        )

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account no longer exists.",
        )

    return user