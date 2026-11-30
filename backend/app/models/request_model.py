"""MongoDB exchange_requests data-access helpers for BookLoopDB."""

from datetime import datetime, timezone
from typing import Dict, List, Optional
from bson import ObjectId
from pymongo import ASCENDING, DESCENDING
from pymongo.collection import Collection

from ..models.book_model import (
    fetch_owners_map,
    get_books_collection,
    parse_object_id,
    serialize_book,
)
from ..utils.db import get_db

_request_indexes_ready = False


def get_requests_collection() -> Collection:
    """Return the exchange_requests collection and ensure indexes exist."""
    global _request_indexes_ready
    db = get_db()
    collection = db["exchange_requests"]

    if not _request_indexes_ready:
        collection.create_index([("requester_id", ASCENDING), ("created_at", DESCENDING)])
        collection.create_index([("owner_id", ASCENDING), ("created_at", DESCENDING)])
        collection.create_index(
            [
                ("requester_id", ASCENDING),
                ("requested_book_id", ASCENDING),
                ("status", ASCENDING),
            ]
        )
        _request_indexes_ready = True

    return collection


def create_exchange_request(
    *,
    requested_book_id: ObjectId,
    requester_id: ObjectId,
    owner_id: ObjectId,
    request_type: str,
    offered_book_id: Optional[ObjectId] = None,
    message: str = "",
) -> dict:
    """Insert a new Pending exchange request document and return it."""
    now = datetime.now(timezone.utc)
    document = {
        "requested_book_id": requested_book_id,
        "requester_id": requester_id,
        "owner_id": owner_id,
        "request_type": request_type,
        "offered_book_id": offered_book_id,
        "message": message,
        "status": "Pending",
        "created_at": now,
        "updated_at": now,
    }
    result = get_requests_collection().insert_one(document)
    document["_id"] = result.inserted_id
    return document


def find_pending_duplicate(
    requester_id: ObjectId,
    requested_book_id: ObjectId,
) -> Optional[dict]:
    """Return an existing Pending request for the same user & requested book."""
    return get_requests_collection().find_one(
        {
            "requester_id": requester_id,
            "requested_book_id": requested_book_id,
            "status": "Pending",
        }
    )


def find_request_by_id(request_id: str) -> Optional[dict]:
    """Fetch a single exchange request by ObjectId."""
    oid = parse_object_id(request_id)
    if oid is None:
        return None
    return get_requests_collection().find_one({"_id": oid})


def list_sent_requests(requester_id: str) -> List[dict]:
    """List outgoing exchange requests created by requester_id, newest first."""
    oid = parse_object_id(requester_id)
    if oid is None:
        return []
    return list(
        get_requests_collection()
        .find({"requester_id": oid})
        .sort("created_at", DESCENDING)
    )


def list_received_requests(owner_id: str) -> List[dict]:
    """List incoming exchange requests targeting owner_id's books, newest first."""
    oid = parse_object_id(owner_id)
    if oid is None:
        return []
    return list(
        get_requests_collection()
        .find({"owner_id": oid})
        .sort("created_at", DESCENDING)
    )


def update_request_status(request_id: str, new_status: str) -> Optional[dict]:
    """Update status and updated_at on an exchange request and return it."""
    oid = parse_object_id(request_id)
    if oid is None:
        return None
    get_requests_collection().update_one(
        {"_id": oid},
        {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc)}},
    )
    return get_requests_collection().find_one({"_id": oid})


def reject_competing_pending_requests(
    *,
    accepted_request_id: ObjectId,
    exchanged_book_ids: List[ObjectId],
) -> None:
    """Reject other Pending requests referencing books that were just exchanged."""
    valid_book_ids = [oid for oid in exchanged_book_ids if isinstance(oid, ObjectId)]
    if not valid_book_ids:
        return

    get_requests_collection().update_many(
        {
            "_id": {"$ne": accepted_request_id},
            "status": "Pending",
            "$or": [
                {"requested_book_id": {"$in": valid_book_ids}},
                {"offered_book_id": {"$in": valid_book_ids}},
            ],
        },
        {"$set": {"status": "Rejected", "updated_at": datetime.now(timezone.utc)}},
    )


def _fetch_books_map(book_ids: List[ObjectId]) -> Dict[str, dict]:
    """Batch-fetch serialized book dictionaries keyed by stringified ID."""
    unique_ids = list({oid for oid in book_ids if isinstance(oid, ObjectId)})
    if not unique_ids:
        return {}

    book_docs = list(get_books_collection().find({"_id": {"$in": unique_ids}}))
    owners_map = fetch_owners_map([doc["owner_id"] for doc in book_docs])
    return {
        str(doc["_id"]): serialize_book(doc, owners_map.get(str(doc["owner_id"])))
        for doc in book_docs
    }


def enrich_requests(request_docs: List[dict]) -> List[dict]:
    """Serialize request docs with embedded requested/offered book & user info."""
    if not request_docs:
        return []

    book_ids: List[ObjectId] = []
    user_ids: List[ObjectId] = []
    for doc in request_docs:
        book_ids.append(doc["requested_book_id"])
        if doc.get("offered_book_id"):
            book_ids.append(doc["offered_book_id"])
        user_ids.append(doc["requester_id"])
        user_ids.append(doc["owner_id"])

    books_map = _fetch_books_map(book_ids)
    users_map = fetch_owners_map(user_ids)

    enriched: List[dict] = []
    for doc in request_docs:
        req_book_id = str(doc["requested_book_id"])
        offered_book_id = (
            str(doc["offered_book_id"]) if doc.get("offered_book_id") else None
        )
        requester_id = str(doc["requester_id"])
        owner_id = str(doc["owner_id"])
        created_at = doc.get("created_at")
        updated_at = doc.get("updated_at")

        enriched.append(
            {
                "id": str(doc["_id"]),
                "requested_book_id": req_book_id,
                "requester_id": requester_id,
                "owner_id": owner_id,
                "request_type": doc.get("request_type", "Simple"),
                "offered_book_id": offered_book_id,
                "message": doc.get("message", ""),
                "status": doc.get("status", "Pending"),
                "requested_book": books_map.get(req_book_id),
                "offered_book": books_map.get(offered_book_id)
                if offered_book_id
                else None,
                "requester": users_map.get(
                    requester_id,
                    {"id": requester_id, "full_name": "Student", "university": ""},
                ),
                "owner": users_map.get(
                    owner_id,
                    {"id": owner_id, "full_name": "Student", "university": ""},
                ),
                "created_at": created_at.isoformat() if created_at else None,
                "updated_at": updated_at.isoformat() if updated_at else None,
            }
        )

    return enriched
