"""Business logic for BookLoop book listings CRUD, search, and authorization."""

from datetime import datetime, timezone
from typing import Dict, List, Optional

from ..models.book_model import (
    create_book,
    delete_book_by_id,
    fetch_owners_map,
    find_book_by_id,
    list_books,
    parse_object_id,
    serialize_book,
    update_book_by_id,
)
from ..models.request_model import get_requests_collection
from ..utils.validators import validate_book_payload


class BookError(Exception):
    """Domain exception carrying an HTTP status code and field errors."""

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


def add_book(*, owner_id: str, raw_payload: dict) -> dict:
    """Validate input and create a new book listing owned by owner_id."""
    cleaned, errors = validate_book_payload(raw_payload)
    if errors:
        raise BookError(
            "Validation failed. Please check the highlighted fields.",
            status_code=400,
            errors=errors,
        )

    book_doc = create_book(owner_id=owner_id, book_data=cleaned)
    owners_map = fetch_owners_map([book_doc["owner_id"]])
    return serialize_book(book_doc, owners_map.get(owner_id))


def browse_books(
    *,
    search: str = "",
    category: str = "",
    condition: str = "",
    exchange_type: str = "",
    owner_id: str = "",
    available_only: bool = True,
) -> List[dict]:
    """Return serialized books matching optional search and filter parameters."""
    docs = list_books(
        search=search,
        category=category,
        condition=condition,
        exchange_type=exchange_type,
        owner_id=owner_id,
        available_only=available_only,
    )
    owners_map = fetch_owners_map([doc["owner_id"] for doc in docs])
    return [
        serialize_book(doc, owners_map.get(str(doc["owner_id"])))
        for doc in docs
    ]


def get_book_details(book_id: str) -> dict:
    """Return a single book by ObjectId, raising 400/404 when invalid/missing."""
    if parse_object_id(book_id) is None:
        raise BookError("Invalid book ID format.", status_code=400)

    doc = find_book_by_id(book_id)
    if doc is None:
        raise BookError("Book listing not found.", status_code=404)

    owners_map = fetch_owners_map([doc["owner_id"]])
    return serialize_book(doc, owners_map.get(str(doc["owner_id"])))


def edit_book(*, book_id: str, current_user_id: str, raw_payload: dict) -> dict:
    """Verify ownership, validate updates, and update a book listing."""
    if parse_object_id(book_id) is None:
        raise BookError("Invalid book ID format.", status_code=400)

    existing = find_book_by_id(book_id)
    if existing is None:
        raise BookError("Book listing not found.", status_code=404)

    if str(existing["owner_id"]) != current_user_id:
        raise BookError(
            "You do not have permission to edit this book listing.",
            status_code=403,
        )

    cleaned, errors = validate_book_payload(raw_payload)
    if errors:
        raise BookError(
            "Validation failed. Please check the highlighted fields.",
            status_code=400,
            errors=errors,
        )

    updated = update_book_by_id(book_id, cleaned)
    owners_map = fetch_owners_map([updated["owner_id"]])
    return serialize_book(updated, owners_map.get(current_user_id))


def remove_book(*, book_id: str, current_user_id: str) -> None:
    """Verify ownership, delete listing, and reject pending requests referencing it."""
    book_oid = parse_object_id(book_id)
    if book_oid is None:
        raise BookError("Invalid book ID format.", status_code=400)

    existing = find_book_by_id(book_id)
    if existing is None:
        raise BookError("Book listing not found.", status_code=404)

    if str(existing["owner_id"]) != current_user_id:
        raise BookError(
            "You do not have permission to delete this book listing.",
            status_code=403,
        )

    deleted = delete_book_by_id(book_id)
    if not deleted:
        raise BookError("Book listing not found.", status_code=404)

    get_requests_collection().update_many(
        {
            "status": "Pending",
            "$or": [
                {"requested_book_id": book_oid},
                {"offered_book_id": book_oid},
            ],
        },
        {"$set": {"status": "Rejected", "updated_at": datetime.now(timezone.utc)}},
    )
