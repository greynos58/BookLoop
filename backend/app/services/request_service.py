"""Business logic for Simple and Book-for-Book Exchange requests."""

from typing import Dict, List, Optional

from ..models.book_model import (
    find_book_by_id,
    is_book_available,
    parse_object_id,
    set_books_status,
)
from ..models.request_model import (
    create_exchange_request,
    enrich_requests,
    find_pending_duplicate,
    find_request_by_id,
    list_received_requests,
    list_sent_requests,
    reject_competing_pending_requests,
    update_request_status,
)
from ..utils.validators import validate_request_payload


class RequestError(Exception):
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


def send_exchange_request(*, requester_id: str, raw_payload: dict) -> dict:
    """Validate and create a Simple or Book-for-Book Exchange request."""
    cleaned, errors = validate_request_payload(raw_payload)
    if errors:
        raise RequestError(
            "Validation failed. Please check the highlighted fields.",
            status_code=400,
            errors=errors,
        )

    requester_oid = parse_object_id(requester_id)
    requested_book_oid = parse_object_id(cleaned["requested_book_id"])
    if requester_oid is None or requested_book_oid is None:
        raise RequestError(
            "Invalid book ID format.",
            status_code=400,
            errors={"requested_book_id": "Invalid book ID format."},
        )

    requested_book = find_book_by_id(cleaned["requested_book_id"])
    if requested_book is None:
        raise RequestError("Requested book listing not found.", status_code=404)

    if str(requested_book["owner_id"]) == requester_id:
        raise RequestError(
            "You cannot request your own book listing.",
            status_code=400,
        )

    if not is_book_available(requested_book):
        raise RequestError(
            "This book is no longer available for requests.",
            status_code=409,
        )

    offered_book_oid = None
    if cleaned["request_type"] == "Exchange":
        offered_id_str = cleaned["offered_book_id"] or ""
        offered_book_oid = parse_object_id(offered_id_str)
        if offered_book_oid is None:
            raise RequestError(
                "Invalid offered book ID format.",
                status_code=400,
                errors={"offered_book_id": "Invalid offered book ID format."},
            )

        if offered_book_oid == requested_book_oid:
            raise RequestError(
                "You cannot offer the same book you are requesting.",
                status_code=400,
                errors={"offered_book_id": "Select one of your own books."},
            )

        offered_book = find_book_by_id(offered_id_str)
        if offered_book is None:
            raise RequestError(
                "Offered book listing not found.",
                status_code=404,
                errors={"offered_book_id": "Selected book no longer exists."},
            )

        if str(offered_book["owner_id"]) != requester_id:
            raise RequestError(
                "You can only offer one of your own book listings in exchange.",
                status_code=403,
                errors={"offered_book_id": "Offered book must belong to you."},
            )

        if not is_book_available(offered_book):
            raise RequestError(
                "The offered book is no longer available.",
                status_code=409,
                errors={"offered_book_id": "Offered book is unavailable."},
            )

    duplicate = find_pending_duplicate(requester_oid, requested_book_oid)
    if duplicate is not None:
        raise RequestError(
            "You already have a pending request for this book.",
            status_code=409,
        )

    req_doc = create_exchange_request(
        requested_book_id=requested_book_oid,
        requester_id=requester_oid,
        owner_id=requested_book["owner_id"],
        request_type=cleaned["request_type"],
        offered_book_id=offered_book_oid,
        message=cleaned["message"],
    )
    return enrich_requests([req_doc])[0]


def get_sent_requests(requester_id: str) -> List[dict]:
    """Return all outgoing requests sent by requester_id."""
    docs = list_sent_requests(requester_id)
    return enrich_requests(docs)


def get_received_requests(owner_id: str) -> List[dict]:
    """Return all incoming requests received by owner_id."""
    docs = list_received_requests(owner_id)
    return enrich_requests(docs)


def get_request_details(*, request_id: str, current_user_id: str) -> dict:
    """Return full details for a single request if user is requester or owner."""
    if parse_object_id(request_id) is None:
        raise RequestError("Invalid request ID format.", status_code=400)

    req_doc = find_request_by_id(request_id)
    if req_doc is None:
        raise RequestError("Exchange request not found.", status_code=404)

    if (
        str(req_doc["requester_id"]) != current_user_id
        and str(req_doc["owner_id"]) != current_user_id
    ):
        raise RequestError(
            "You do not have permission to view this request.",
            status_code=403,
        )

    return enrich_requests([req_doc])[0]


def _authorize_owner_decision(request_id: str, current_user_id: str) -> dict:
    """Ensure request exists, is Pending, and belongs to current_user_id as owner."""
    if parse_object_id(request_id) is None:
        raise RequestError("Invalid request ID format.", status_code=400)

    req_doc = find_request_by_id(request_id)
    if req_doc is None:
        raise RequestError("Exchange request not found.", status_code=404)

    if str(req_doc["owner_id"]) != current_user_id:
        raise RequestError(
            "Only the owner of the requested book can respond to this request.",
            status_code=403,
        )

    if req_doc.get("status") != "Pending":
        raise RequestError(
            f"This request has already been {req_doc.get('status', '').lower()}.",
            status_code=409,
        )

    return req_doc


def accept_request(*, request_id: str, current_user_id: str) -> dict:
    """Accept a pending request, mark books unavailable, and reject competing offers."""
    req_doc = _authorize_owner_decision(request_id, current_user_id)

    requested_book = find_book_by_id(str(req_doc["requested_book_id"]))
    if not is_book_available(requested_book):
        raise RequestError(
            "The requested book is no longer available.",
            status_code=409,
        )

    exchanged_book_ids = [req_doc["requested_book_id"]]

    if req_doc.get("request_type") == "Exchange" and req_doc.get("offered_book_id"):
        offered_book = find_book_by_id(str(req_doc["offered_book_id"]))
        if not is_book_available(offered_book):
            raise RequestError(
                "The offered book is no longer available.",
                status_code=409,
            )
        exchanged_book_ids.append(req_doc["offered_book_id"])

    updated_doc = update_request_status(request_id, "Accepted")
    set_books_status(exchanged_book_ids, "Exchanged")
    reject_competing_pending_requests(
        accepted_request_id=req_doc["_id"],
        exchanged_book_ids=exchanged_book_ids,
    )

    return enrich_requests([updated_doc])[0]


def reject_request(*, request_id: str, current_user_id: str) -> dict:
    """Reject a pending request (owner only)."""
    _authorize_owner_decision(request_id, current_user_id)
    updated_doc = update_request_status(request_id, "Rejected")
    return enrich_requests([updated_doc])[0]
