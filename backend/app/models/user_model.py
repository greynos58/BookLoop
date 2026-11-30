"""MongoDB user data-access helpers for BookLoopDB."""

from datetime import datetime, timezone
from typing import List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ASCENDING, DESCENDING
from pymongo.collection import Collection

from ..utils.db import get_db

USER_ROLES = ("student", "admin")
_indexes_ready = False


def get_users_collection() -> Collection:
    """Return the users collection and ensure its unique email index exists."""
    global _indexes_ready
    db = get_db()
    collection = db["users"]

    if not _indexes_ready:
        collection.create_index([("email", ASCENDING)], unique=True)
        collection.create_index([("role", ASCENDING)])
        collection.create_index([("created_at", DESCENDING)])
        _indexes_ready = True

    return collection


def find_user_by_email(email: str) -> Optional[dict]:
    """Fetch a user document by normalized lowercase email."""
    return get_users_collection().find_one({"email": email.strip().lower()})


def find_user_by_id(user_id: str) -> Optional[dict]:
    """Fetch a user document by stringified ObjectId."""
    try:
        object_id = ObjectId(user_id)
    except (InvalidId, TypeError):
        return None
    return get_users_collection().find_one({"_id": object_id})


def list_all_users() -> List[dict]:
    """Return all user documents sorted by newest registration first."""
    return list(get_users_collection().find().sort("created_at", DESCENDING))


def create_user(
    *,
    full_name: str,
    email: str,
    password_hash: str,
    university: str = "",
    role: str = "student",
) -> dict:
    """Insert a new user document with a hashed password and validated role."""
    if role not in USER_ROLES:
        raise ValueError(f"Unsupported user role: {role}")

    now = datetime.now(timezone.utc)
    document = {
        "full_name": full_name,
        "email": email.strip().lower(),
        "university": university,
        "role": role,
        "password_hash": password_hash,
        "created_at": now,
        "updated_at": now,
    }
    result = get_users_collection().insert_one(document)
    document["_id"] = result.inserted_id
    return document


def serialize_user(user_doc: dict) -> dict:
    """Convert a MongoDB user document to a safe public JSON representation."""
    created_at = user_doc.get("created_at")
    return {
        "id": str(user_doc["_id"]),
        "full_name": user_doc.get("full_name", ""),
        "email": user_doc.get("email", ""),
        "university": user_doc.get("university", ""),
        "role": user_doc.get("role", "student"),
        "created_at": created_at.isoformat() if created_at else None,
    }
