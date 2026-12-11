import logging
from typing import Optional

from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.models.user import User

logger = logging.getLogger(__name__)

# ── PASSWORD HASHING ─────────────────────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# bcrypt limitation
BCRYPT_MAX_LENGTH = 72


def hash_password(password: str) -> str:
    """
    Hash password safely with bcrypt.
    Handles bcrypt 72-byte limitation.
    """
    if not password:
        raise ValueError("Password cannot be empty")

    if len(password) > BCRYPT_MAX_LENGTH:
        logger.warning("Password truncated to 72 characters due to bcrypt limitation")
        password = password[:BCRYPT_MAX_LENGTH]

    return pwd_context.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    """
    Verify password against hashed value.
    Handles bcrypt 72-byte limitation.
    """
    if not password or not hashed:
        return False

    if len(password) > BCRYPT_MAX_LENGTH:
        password = password[:BCRYPT_MAX_LENGTH]

    try:
        return pwd_context.verify(password, hashed)
    except Exception as e:
        logger.error(f"Password verification error: {e}")
        return False


# ── USER QUERIES ─────────────────────────────────────────────────────────────
def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: int) -> Optional[User]:
    return db.query(User).filter(User.id == user_id).first()


# ── CREATE USER ──────────────────────────────────────────────────────────────
def create_user(db: Session, email: str, password: str) -> User:
    """
    Create new user with hashed password.
    """
    existing_user = get_user_by_email(db, email)

    if existing_user:
        logger.warning(f"Signup failed: email already exists ({email})")
        raise ValueError("Email already registered")

    try:
        hashed_password = hash_password(password)

        user = User(
            email=email,
            password=hashed_password
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        logger.info(f"User created: {email}")
        return user

    except Exception as e:
        db.rollback()
        logger.error(f"Error creating user: {e}")
        raise


# ── AUTHENTICATION ───────────────────────────────────────────────────────────
def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    """
    Authenticate user credentials.
    """
    user = get_user_by_email(db, email)

    if not user:
        logger.warning(f"Login failed: user not found ({email})")
        return None

    if not verify_password(password, user.password):
        logger.warning(f"Login failed: wrong password ({email})")
        return None

    logger.info(f"User authenticated: {email}")
    return user