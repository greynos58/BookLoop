"""Book management routes: list, search/filter, detail, create, update, delete."""

from flask import Blueprint, g, jsonify, request

from ..services.book_service import (
    BookError,
    add_book,
    browse_books,
    edit_book,
    get_book_details,
    remove_book,
)
from ..utils.decorators import token_required

books_bp = Blueprint("books", __name__, url_prefix="/api/books")


def _get_json_body() -> dict:
    """Parse JSON request body strictly, raising BookError on invalid payload."""
    if not request.is_json:
        raise BookError("Content-Type must be application/json.", status_code=400)
    data = request.get_json(silent=True)
    if data is None or not isinstance(data, dict):
        raise BookError("Invalid or empty JSON request body.", status_code=400)
    return data


def _book_error_response(exc: BookError):
    """Build structured JSON error response from BookError."""
    body = {"status": "error", "message": exc.message}
    if exc.errors:
        body["errors"] = exc.errors
    return jsonify(body), exc.status_code


@books_bp.get("")
def list_all_books():
    """Browse available books with optional search and attribute filters."""
    search = request.args.get("q") or request.args.get("search") or ""
    category = request.args.get("category") or request.args.get("subject") or ""
    condition = request.args.get("condition") or ""
    exchange_type = request.args.get("exchange_type") or ""
    owner_id = request.args.get("owner_id") or ""
    available_param = (request.args.get("available_only") or "true").strip().lower()
    available_only = available_param not in ("false", "0", "no")

    books = browse_books(
        search=search,
        category=category,
        condition=condition,
        exchange_type=exchange_type,
        owner_id=owner_id,
        available_only=available_only,
    )
    return jsonify({"status": "ok", "count": len(books), "books": books}), 200


@books_bp.get("/<book_id>")
def get_single_book(book_id: str):
    """Fetch full details for a single book listing."""
    try:
        book = get_book_details(book_id)
    except BookError as exc:
        return _book_error_response(exc)

    return jsonify({"status": "ok", "book": book}), 200


@books_bp.post("")
@token_required
def create_new_book():
    """Create a new book listing owned by the authenticated user."""
    try:
        payload = _get_json_body()
        book = add_book(owner_id=g.current_user["id"], raw_payload=payload)
    except BookError as exc:
        return _book_error_response(exc)

    return (
        jsonify(
            {
                "status": "ok",
                "message": "Book listing created successfully.",
                "book": book,
            }
        ),
        201,
    )


@books_bp.put("/<book_id>")
@token_required
def update_existing_book(book_id: str):
    """Update an existing book listing (owner only)."""
    try:
        payload = _get_json_body()
        book = edit_book(
            book_id=book_id,
            current_user_id=g.current_user["id"],
            raw_payload=payload,
        )
    except BookError as exc:
        return _book_error_response(exc)

    return (
        jsonify(
            {
                "status": "ok",
                "message": "Book listing updated successfully.",
                "book": book,
            }
        ),
        200,
    )


@books_bp.delete("/<book_id>")
@token_required
def delete_existing_book(book_id: str):
    """Delete a book listing (owner only)."""
    try:
        remove_book(book_id=book_id, current_user_id=g.current_user["id"])
    except BookError as exc:
        return _book_error_response(exc)

    return (
        jsonify(
            {
                "status": "ok",
                "message": "Book listing deleted successfully.",
            }
        ),
        200,
    )
