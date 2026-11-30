"""Admin services: platform metrics, user oversight, listing moderation, and request monitoring."""

import re
from datetime import datetime, timezone
from typing import Dict, List, Optional
from bson import ObjectId
from pymongo import DESCENDING

from ..models.book_model import (
    delete_book_by_id,
    fetch_owners_map,
    find_book_by_id,
    get_books_collection,
    list_books,
    parse_object_id,
    serialize_book,
)
from ..models.request_model import enrich_requests, get_requests_collection
from ..models.user_model import (
    create_user,
    find_user_by_email,
    find_user_by_id,
    get_users_collection,
    list_all_users,
    serialize_user,
)
from ..services.auth_service import hash_password
from ..utils.validators import EMAIL_REGEX

VALID_REQUEST_STATUSES = ("Pending", "Accepted", "Rejected")


class AdminError(Exception):
    """Domain exception for admin operations."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def get_dashboard_stats() -> dict:
    """Compute live platform statistics from BookLoopDB."""
    users_col = get_users_collection()
    books_col = get_books_collection()
    requests_col = get_requests_collection()

    total_users = users_col.count_documents({})
    total_students = users_col.count_documents(
        {"$or": [{"role": "student"}, {"role": {"$exists": False}}]}
    )
    total_books = books_col.count_documents({})
    available_books = books_col.count_documents(
        {"$or": [{"status": "Available"}, {"status": {"$exists": False}}]}
    )
    total_requests = requests_col.count_documents({})
    pending_requests = requests_col.count_documents({"status": "Pending"})
    accepted_requests = requests_col.count_documents({"status": "Accepted"})
    rejected_requests = requests_col.count_documents({"status": "Rejected"})

    return {
        "total_users": total_users,
        "total_students": total_students,
        "total_books": total_books,
        "available_books": available_books,
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "accepted_requests": accepted_requests,
        "rejected_requests": rejected_requests,
    }


def get_all_users_for_admin() -> List[dict]:
    """Return all registered users with safe metadata (no password hashes or tokens)."""
    docs = list_all_users()
    return [serialize_user(doc) for doc in docs]


def get_user_details_for_admin(user_id: str) -> dict:
    """Return safe details and activity summary for a specific user."""
    if parse_object_id(user_id) is None:
        raise AdminError("Invalid user ID format.", status_code=400)

    user_doc = find_user_by_id(user_id)
    if user_doc is None:
        raise AdminError("User not found.", status_code=404)

    user_oid = user_doc["_id"]
    books_col = get_books_collection()
    requests_col = get_requests_collection()

    user_books = list(books_col.find({"owner_id": user_oid}).sort("created_at", DESCENDING))
    owner_info = {
        "id": str(user_oid),
        "full_name": user_doc.get("full_name", "Student"),
        "university": user_doc.get("university", ""),
    }

    details = serialize_user(user_doc)
    details["activity"] = {
        "books_count": len(user_books),
        "available_books_count": sum(
            1 for b in user_books if b.get("status", "Available") == "Available"
        ),
        "sent_requests_count": requests_col.count_documents({"requester_id": user_oid}),
        "received_requests_count": requests_col.count_documents({"owner_id": user_oid}),
    }
    details["books"] = [serialize_book(b, owner_info) for b in user_books]
    return details


def get_all_books_for_admin(search: str = "") -> List[dict]:
    """Return all book listings across the platform (available and exchanged)."""
    docs = list_books(search=search, available_only=False)
    owners_map = fetch_owners_map([doc["owner_id"] for doc in docs])
    return [
        serialize_book(doc, owners_map.get(str(doc["owner_id"])))
        for doc in docs
    ]


def delete_book_as_admin(book_id: str) -> None:
    """Remove any book listing and reject any pending requests referencing it."""
    book_oid = parse_object_id(book_id)
    if book_oid is None:
        raise AdminError("Invalid book ID format.", status_code=400)

    existing = find_book_by_id(book_id)
    if existing is None:
        raise AdminError("Book listing not found.", status_code=404)

    deleted = delete_book_by_id(book_id)
    if not deleted:
        raise AdminError("Book listing not found.", status_code=404)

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


def get_all_requests_for_admin(status_filter: str = "") -> List[dict]:
    """Return all exchange requests, optionally filtered by status."""
    query: Dict[str, object] = {}
    cleaned_status = status_filter.strip()

    if cleaned_status and cleaned_status.lower() != "all":
        matched = next(
            (s for s in VALID_REQUEST_STATUSES if s.lower() == cleaned_status.lower()),
            None,
        )
        if not matched:
            raise AdminError(
                f"Status filter must be one of: {', '.join(VALID_REQUEST_STATUSES)}.",
                status_code=400,
            )
        query["status"] = re.compile(f"^{re.escape(matched)}$", re.IGNORECASE)

    docs = list(get_requests_collection().find(query).sort("created_at", DESCENDING))
    return enrich_requests(docs)


def seed_admin_account(
    *,
    email: str,
    password: str,
    full_name: str = "BookLoop Admin",
    university: str = "BookLoop Administration",
) -> dict:
    """Create or ensure an admin user from explicit environment-supplied credentials."""
    cleaned_email = (email or "").strip().lower()
    cleaned_name = (full_name or "BookLoop Admin").strip()
    cleaned_uni = (university or "BookLoop Administration").strip()

    if not cleaned_email or not EMAIL_REGEX.match(cleaned_email):
        raise ValueError("ADMIN_EMAIL must be a valid email address.")

    if not password or len(password) < 8:
        raise ValueError("ADMIN_PASSWORD must be at least 8 characters long.")

    password_hash = hash_password(password)
    existing = find_user_by_email(cleaned_email)

    if existing is not None:
        get_users_collection().update_one(
            {"_id": existing["_id"]},
            {
                "$set": {
                    "full_name": cleaned_name,
                    "university": cleaned_uni,
                    "role": "admin",
                    "password_hash": password_hash,
                    "updated_at": datetime.now(timezone.utc),
                }
            },
        )
        updated = find_user_by_id(str(existing["_id"]))
        return {"action": "updated", "user": serialize_user(updated)}

    created = create_user(
        full_name=cleaned_name,
        email=cleaned_email,
        password_hash=password_hash,
        university=cleaned_uni,
        role="admin",
    )
    return {"action": "created", "user": serialize_user(created)}
