"""MongoDB books data-access helpers for BookLoopDB."""

import re
from datetime import datetime, timezone
from typing import Dict, List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ASCENDING, DESCENDING
from pymongo.collection import Collection

from ..utils.db import get_db

_book_indexes_ready = False


def get_books_collection() -> Collection:
    """Return the books collection and ensure query indexes exist."""
    global _book_indexes_ready
    db = get_db()
    collection = db["books"]

    if not _book_indexes_ready:
        collection.create_index([("created_at", DESCENDING)])
        collection.create_index([("owner_id", ASCENDING)])
        collection.create_index([("status", ASCENDING)])
        collection.create_index([("category", ASCENDING)])
        collection.create_index([("exchange_type", ASCENDING)])
        collection.create_index([("condition", ASCENDING)])
        _book_indexes_ready = True

    return collection


def parse_object_id(raw_id: str) -> Optional[ObjectId]:
    """Convert a string ID to ObjectId, returning None if invalid."""
    if not isinstance(raw_id, str) or not ObjectId.is_valid(raw_id):
        return None
    try:
        return ObjectId(raw_id)
    except InvalidId:
        return None


def create_book(*, owner_id: str, book_data: dict) -> dict:
    """Insert a new book document in BookLoopDB.books and return it."""
    owner_oid = parse_object_id(owner_id)
    if owner_oid is None:
        raise ValueError("Invalid owner ObjectId.")

    now = datetime.now(timezone.utc)
    document = {
        "title": book_data["title"],
        "author": book_data["author"],
        "isbn": book_data.get("isbn", ""),
        "category": book_data["category"],
        "course_code": book_data["course_code"],
        "description": book_data["description"],
        "condition": book_data["condition"],
        "exchange_type": book_data["exchange_type"],
        "price": book_data.get("price"),
        "campus": book_data["campus"],
        "status": "Available",
        "owner_id": owner_oid,
        "created_at": now,
        "updated_at": now,
    }
    result = get_books_collection().insert_one(document)
    document["_id"] = result.inserted_id
    return document


def list_books(
    *,
    search: str = "",
    category: str = "",
    condition: str = "",
    exchange_type: str = "",
    owner_id: str = "",
    available_only: bool = True,
) -> List[dict]:
    """Query books matching optional search term and filters, newest first."""
    clauses: List[Dict[str, object]] = []

    if available_only:
        clauses.append(
            {"$or": [{"status": "Available"}, {"status": {"$exists": False}}]}
        )

    if owner_id:
        owner_oid = parse_object_id(owner_id)
        if owner_oid is None:
            return []
        clauses.append({"owner_id": owner_oid})

    cleaned_search = search.strip()
    if cleaned_search:
        pattern = re.compile(re.escape(cleaned_search), re.IGNORECASE)
        clauses.append(
            {
                "$or": [
                    {"title": pattern},
                    {"author": pattern},
                    {"category": pattern},
                    {"course_code": pattern},
                ]
            }
        )

    if category and category.strip().lower() != "all":
        clauses.append(
            {
                "category": re.compile(
                    f"^{re.escape(category.strip())}$", re.IGNORECASE
                )
            }
        )

    if condition and condition.strip().lower() != "all":
        clauses.append(
            {
                "condition": re.compile(
                    f"^{re.escape(condition.strip())}$", re.IGNORECASE
                )
            }
        )

    if exchange_type and exchange_type.strip().lower() != "all":
        clauses.append(
            {
                "exchange_type": re.compile(
                    f"^{re.escape(exchange_type.strip())}$", re.IGNORECASE
                )
            }
        )

    query: Dict[str, object] = {"$and": clauses} if clauses else {}
    return list(get_books_collection().find(query).sort("created_at", DESCENDING))


def is_book_available(book_doc: Optional[dict]) -> bool:
    """Return True if book_doc exists and has Available status."""
    if not book_doc:
        return False
    return book_doc.get("status", "Available") == "Available"


def set_books_status(book_ids: List[ObjectId], status: str) -> None:
    """Update status and updated_at for one or more books."""
    valid_ids = [oid for oid in book_ids if isinstance(oid, ObjectId)]
    if not valid_ids:
        return
    get_books_collection().update_many(
        {"_id": {"$in": valid_ids}},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc)}},
    )


def find_book_by_id(book_id: str) -> Optional[dict]:
    """Fetch a single book document by stringified ObjectId."""
    oid = parse_object_id(book_id)
    if oid is None:
        return None
    return get_books_collection().find_one({"_id": oid})


def update_book_by_id(book_id: str, book_data: dict) -> Optional[dict]:
    """Update fields on an existing book document and return the updated doc."""
    oid = parse_object_id(book_id)
    if oid is None:
        return None

    updates = {
        "title": book_data["title"],
        "author": book_data["author"],
        "isbn": book_data.get("isbn", ""),
        "category": book_data["category"],
        "course_code": book_data["course_code"],
        "description": book_data["description"],
        "condition": book_data["condition"],
        "exchange_type": book_data["exchange_type"],
        "price": book_data.get("price"),
        "campus": book_data["campus"],
        "updated_at": datetime.now(timezone.utc),
    }

    get_books_collection().update_one({"_id": oid}, {"$set": updates})
    return get_books_collection().find_one({"_id": oid})


def delete_book_by_id(book_id: str) -> bool:
    """Delete a book document by ObjectId and return True if deleted."""
    oid = parse_object_id(book_id)
    if oid is None:
        return False
    result = get_books_collection().delete_one({"_id": oid})
    return result.deleted_count == 1


def fetch_owners_map(owner_ids: List[ObjectId]) -> Dict[str, dict]:
    """Batch-fetch public owner metadata from users collection."""
    unique_ids = list({oid for oid in owner_ids if isinstance(oid, ObjectId)})
    if not unique_ids:
        return {}

    users_col = get_db()["users"]
    cursor = users_col.find(
        {"_id": {"$in": unique_ids}},
        {"full_name": 1, "university": 1},
    )
    return {
        str(doc["_id"]): {
            "id": str(doc["_id"]),
            "full_name": doc.get("full_name", "Student"),
            "university": doc.get("university", ""),
        }
        for doc in cursor
    }


def serialize_book(book_doc: dict, owner_info: Optional[dict] = None) -> dict:
    """Serialize a MongoDB book document to a clean JSON dictionary."""
    created_at = book_doc.get("created_at")
    updated_at = book_doc.get("updated_at")
    owner_id_str = str(book_doc["owner_id"])

    resolved_owner = owner_info or {
        "id": owner_id_str,
        "full_name": "Student",
        "university": "",
    }

    return {
        "id": str(book_doc["_id"]),
        "title": book_doc.get("title", ""),
        "author": book_doc.get("author", ""),
        "isbn": book_doc.get("isbn", ""),
        "category": book_doc.get("category", ""),
        "course_code": book_doc.get("course_code", ""),
        "description": book_doc.get("description", ""),
        "condition": book_doc.get("condition", ""),
        "exchange_type": book_doc.get("exchange_type", ""),
        "price": book_doc.get("price"),
        "campus": book_doc.get("campus", ""),
        "status": book_doc.get("status", "Available"),
        "owner_id": owner_id_str,
        "owner": resolved_owner,
        "created_at": created_at.isoformat() if created_at else None,
        "updated_at": updated_at.isoformat() if updated_at else None,
    }
