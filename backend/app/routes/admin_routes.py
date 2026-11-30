"""Admin-only routes protected by JWT and role-based access control."""

from flask import Blueprint, jsonify, request

from ..services.admin_service import (
    AdminError,
    delete_book_as_admin,
    get_all_books_for_admin,
    get_all_requests_for_admin,
    get_all_users_for_admin,
    get_dashboard_stats,
    get_user_details_for_admin,
)
from ..utils.decorators import admin_required

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def _admin_error_response(exc: AdminError):
    """Build structured JSON error response from AdminError."""
    return jsonify({"status": "error", "message": exc.message}), exc.status_code


@admin_bp.get("/stats")
@admin_required
def admin_stats():
    """Return platform-wide BookLoopDB counts for admin dashboard."""
    stats = get_dashboard_stats()
    return jsonify({"status": "ok", "stats": stats}), 200


@admin_bp.get("/users")
@admin_required
def admin_list_users():
    """List all registered users without password hashes or tokens."""
    users = get_all_users_for_admin()
    return jsonify({"status": "ok", "count": len(users), "users": users}), 200


@admin_bp.get("/users/<user_id>")
@admin_required
def admin_user_details(user_id: str):
    """Return safe user details and activity summary for a single user."""
    try:
        user = get_user_details_for_admin(user_id)
    except AdminError as exc:
        return _admin_error_response(exc)
    return jsonify({"status": "ok", "user": user}), 200


@admin_bp.get("/books")
@admin_required
def admin_list_books():
    """List all book listings (available and exchanged) for moderation."""
    search = request.args.get("q") or request.args.get("search") or ""
    books = get_all_books_for_admin(search=search)
    return jsonify({"status": "ok", "count": len(books), "books": books}), 200


@admin_bp.delete("/books/<book_id>")
@admin_required
def admin_delete_book(book_id: str):
    """Remove an inappropriate or invalid book listing as admin."""
    try:
        delete_book_as_admin(book_id)
    except AdminError as exc:
        return _admin_error_response(exc)
    return (
        jsonify(
            {
                "status": "ok",
                "message": "Book listing removed by administrator.",
            }
        ),
        200,
    )


@admin_bp.get("/requests")
@admin_required
def admin_list_requests():
    """List all exchange requests with optional status filtering."""
    status_filter = request.args.get("status") or ""
    try:
        requests_list = get_all_requests_for_admin(status_filter=status_filter)
    except AdminError as exc:
        return _admin_error_response(exc)
    return (
        jsonify(
            {
                "status": "ok",
                "count": len(requests_list),
                "requests": requests_list,
            }
        ),
        200,
    )
