"""Authentication routes for registration, login, session lookup, and logout."""

from flask import Blueprint, current_app, g, jsonify, make_response, request

from ..services.auth_service import AuthError, login_user, register_user
from ..utils.decorators import token_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _attach_auth_cookie(response, token: str) -> None:
    """Set an HttpOnly SameSite=Lax JWT cookie on the HTTP response."""
    cookie_name = current_app.config.get("AUTH_COOKIE_NAME", "bookloop_token")
    exp_hours = current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    response.set_cookie(
        cookie_name,
        value=token,
        max_age=exp_hours * 3600,
        httponly=True,
        samesite="Lax",
        secure=current_app.config.get("COOKIE_SECURE", False),
        path="/",
    )


def _get_json_body() -> dict:
    """Parse JSON request body strictly, raising AuthError on invalid payload."""
    if not request.is_json:
        raise AuthError(
            "Content-Type must be application/json.",
            status_code=400,
        )
    data = request.get_json(silent=True)
    if data is None or not isinstance(data, dict):
        raise AuthError(
            "Invalid or empty JSON request body.",
            status_code=400,
        )
    return data


@auth_bp.post("/register")
def register():
    """Register a new student account in BookLoopDB."""
    try:
        payload = _get_json_body()
        user, token = register_user(payload)
    except AuthError as exc:
        body = {"status": "error", "message": exc.message}
        if exc.errors:
            body["errors"] = exc.errors
        return jsonify(body), exc.status_code

    response = make_response(
        jsonify(
            {
                "status": "ok",
                "message": "Account created successfully.",
                "user": user,
                "token": token,
            }
        ),
        201,
    )
    _attach_auth_cookie(response, token)
    return response


@auth_bp.post("/login")
def login():
    """Authenticate an existing user and issue a JWT token."""
    try:
        payload = _get_json_body()
        user, token = login_user(payload)
    except AuthError as exc:
        body = {"status": "error", "message": exc.message}
        if exc.errors:
            body["errors"] = exc.errors
        return jsonify(body), exc.status_code

    response = make_response(
        jsonify(
            {
                "status": "ok",
                "message": "Login successful.",
                "user": user,
                "token": token,
            }
        ),
        200,
    )
    _attach_auth_cookie(response, token)
    return response


@auth_bp.get("/me")
@token_required
def current_user():
    """Return the currently authenticated user profile."""
    return jsonify({"status": "ok", "user": g.current_user}), 200


@auth_bp.post("/logout")
def logout():
    """Clear the HttpOnly authentication cookie."""
    cookie_name = current_app.config.get("AUTH_COOKIE_NAME", "bookloop_token")
    response = make_response(
        jsonify({"status": "ok", "message": "Logged out successfully."}),
        200,
    )
    response.delete_cookie(cookie_name, path="/", samesite="Lax")
    return response
