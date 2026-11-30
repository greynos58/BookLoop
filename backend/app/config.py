"""Application configuration loaded from environment variables."""

import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _resolve_jwt_secret(flask_env: str) -> str:
    """Read JWT_SECRET_KEY from environment, requiring it in production."""
    configured = os.getenv("JWT_SECRET_KEY", "").strip()
    if configured:
        return configured
    if flask_env == "production":
        raise RuntimeError(
            "JWT_SECRET_KEY must be set explicitly in production."
        )
    return secrets.token_hex(32)


class Config:
    """Base Flask, MongoDB, and JWT configuration."""

    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = os.getenv("FLASK_DEBUG", "True").lower() in ("true", "1", "yes")
    PORT = int(os.getenv("PORT", "5000"))

    MONGO_URI = os.getenv("MONGO_URI", "")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "BookLoopDB")
    MONGO_SERVER_SELECTION_TIMEOUT_MS = int(
        os.getenv("MONGO_SERVER_SELECTION_TIMEOUT_MS", "3000")
    )

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    JWT_SECRET_KEY = _resolve_jwt_secret(FLASK_ENV)
    JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))
    AUTH_COOKIE_NAME = os.getenv("AUTH_COOKIE_NAME", "bookloop_token")
    COOKIE_SECURE = os.getenv("COOKIE_SECURE", "False").lower() in (
        "true",
        "1",
        "yes",
    )
