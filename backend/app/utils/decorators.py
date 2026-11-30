"""Authentication decorators for protected Flask routes."""

from functools import wraps
from typing import Optional
import jwt
from flask import current_app, g, jsonify, request

from ..models.user_model import find_user_by_id, serialize_user
from ..services.auth_service import decode_jwt_token


def extract_token_from_request() -> Optional[str]:
    """Extract JWT from Authorization Bearer header or HttpOnly auth cookie."""
    auth_header = request.headers.get("Authorization", "").strip()
    if auth_header.lower().startswith("bearer "):
        bearer_token = auth_header[7:].strip()
        if bearer_token:
            return bearer_token

    cookie_name = current_app.config.get("AUTH_COOKIE_NAME", "bookloop_token")
    cookie_token = request.cookies.get(cookie_name)
    if cookie_token:
        return cookie_token.strip()

    return None


def token_required(view_func):
    """Require a valid JWT token and attach the serialized user to flask.g."""

    @wraps(view_func)
    def wrapper(*args, **kwargs):
        token = extract_token_from_request()
        if not token:
            return (
                jsonify(
                    {
                        "status": "error",
                        "message": "Authentication required. Missing token.",
                    }
                ),
                401,
            )

        try:
            payload = decode_jwt_token(token)
        except jwt.ExpiredSignatureError:
            return (
                jsonify(
                    {
                        "status": "error",
                        "message": "Session expired. Please log in again.",
                    }
                ),
                401,
            )
        except jwt.InvalidTokenError:
            return (
                jsonify(
                    {
                        "status": "error",
                        "message": "Invalid authentication token.",
                    }
                ),
                401,
            )

        user_doc = find_user_by_id(payload.get("sub", ""))
        if user_doc is None:
            return (
                jsonify(
                    {
                        "status": "error",
                        "message": "Authenticated user no longer exists.",
                    }
                ),
                401,
            )

        g.current_user = serialize_user(user_doc)
        return view_func(*args, **kwargs)

    return wrapper


def admin_required(view_func):
    """Require an authenticated user with the 'admin' role."""

    @wraps(view_func)
    @token_required
    def wrapper(*args, **kwargs):
        if g.current_user.get("role") != "admin":
            return (
                jsonify(
                    {
                        "status": "error",
                        "message": "Access denied. Administrator privileges required.",
                    }
                ),
                403,
            )
        return view_func(*args, **kwargs)

    return wrapper
