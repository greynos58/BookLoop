"""Authentication service: bcrypt hashing, JWT generation, and user auth workflows."""

from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple
import bcrypt
import jwt
from flask import current_app
from pymongo.errors import DuplicateKeyError

from ..models.user_model import (
    create_user,
    find_user_by_email,
    serialize_user,
)
from ..utils.validators import validate_login_payload, validate_register_payload


class AuthError(Exception):
    """Domain exception carrying an HTTP status code and structured error details."""

    def __init__(
        self,
        message: str,
        status_code: int = 400,
        errors: Optional[Dict[str, str]] = None,
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.errors = errors or {}


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using bcrypt with a random salt."""
    hashed = bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored bcrypt hash."""
    if not plain_password or not password_hash:
        return False
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        password_hash.encode("utf-8"),
    )


def generate_jwt_token(user_doc: dict) -> str:
    """Issue a signed HS256 JWT token for the authenticated user."""
    now = datetime.now(timezone.utc)
    exp_hours = current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    secret = current_app.config["JWT_SECRET_KEY"]

    payload = {
        "sub": str(user_doc["_id"]),
        "email": user_doc["email"],
        "full_name": user_doc["full_name"],
        "role": user_doc.get("role", "student"),
        "iat": now,
        "exp": now + timedelta(hours=exp_hours),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_jwt_token(token: str) -> dict:
    """Decode and validate a signed JWT token."""
    secret = current_app.config["JWT_SECRET_KEY"]
    return jwt.decode(token, secret, algorithms=["HS256"])


def register_user(raw_payload: dict) -> Tuple[dict, str]:
    """Validate input, enforce unique email, store bcrypt hash, and issue JWT."""
    cleaned, errors = validate_register_payload(raw_payload)
    if errors:
        raise AuthError(
            "Validation failed. Please check the highlighted fields.",
            status_code=400,
            errors=errors,
        )

    existing = find_user_by_email(cleaned["email"])
    if existing is not None:
        raise AuthError(
            "An account with this email already exists.",
            status_code=409,
            errors={"email": "This email is already registered."},
        )

    password_hash = hash_password(cleaned["password"])

    try:
        user_doc = create_user(
            full_name=cleaned["full_name"],
            email=cleaned["email"],
            password_hash=password_hash,
            university=cleaned["university"],
            role="student",
        )
    except DuplicateKeyError:
        raise AuthError(
            "An account with this email already exists.",
            status_code=409,
            errors={"email": "This email is already registered."},
        )

    token = generate_jwt_token(user_doc)
    return serialize_user(user_doc), token


def login_user(raw_payload: dict) -> Tuple[dict, str]:
    """Validate credentials, verify bcrypt hash, and issue a fresh JWT."""
    cleaned, errors = validate_login_payload(raw_payload)
    if errors:
        raise AuthError(
            "Validation failed. Please check the highlighted fields.",
            status_code=400,
            errors=errors,
        )

    user_doc = find_user_by_email(cleaned["email"])
    if user_doc is None or not verify_password(
        cleaned["password"], user_doc.get("password_hash", "")
    ):
        raise AuthError(
            "Invalid email or password.",
            status_code=401,
        )

    token = generate_jwt_token(user_doc)
    return serialize_user(user_doc), token
