"""
session_store.py – Lightweight in-process session store.

Stores { session_token -> user_id } in memory.
No Redis, no JWT, no external deps – exactly what was asked for.
On server restart sessions are lost (users must log in again).
"""

import secrets
from typing import Dict, Optional

# token -> user_id
_sessions: Dict[str, int] = {}

SESSION_COOKIE = "verigen_session"
TOKEN_BYTES    = 32   # 256-bit random token


def create_session(user_id: int) -> str:
    token = secrets.token_hex(TOKEN_BYTES)
    _sessions[token] = user_id
    return token


def get_user_id(token: str) -> Optional[int]:
    return _sessions.get(token)


def delete_session(token: str) -> None:
    _sessions.pop(token, None)