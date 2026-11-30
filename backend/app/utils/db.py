"""MongoDB connection utility using PyMongo."""

from typing import Optional, Tuple
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import ConfigurationError, PyMongoError

_mongo_client: Optional[MongoClient] = None
_mongo_db: Optional[Database] = None
_db_name: str = "BookLoopDB"
_init_error: Optional[str] = None


def init_db(app) -> None:
    """Initialize the PyMongo client and select the configured database."""
    global _mongo_client, _mongo_db, _db_name, _init_error

    mongo_uri = (app.config.get("MONGO_URI") or "").strip()
    configured_db_name = (app.config.get("MONGO_DB_NAME") or "BookLoopDB").strip()
    timeout_ms = app.config.get("MONGO_SERVER_SELECTION_TIMEOUT_MS", 3000)

    _db_name = configured_db_name
    _init_error = None

    if not mongo_uri:
        _mongo_client = None
        _mongo_db = None
        _init_error = "MONGO_URI is not configured in the environment."
        app.logger.warning(_init_error)
        return

    try:
        client = MongoClient(
            mongo_uri,
            serverSelectionTimeoutMS=timeout_ms,
            connectTimeoutMS=timeout_ms,
        )

        # Prefer explicit database in URI if present, otherwise use MONGO_DB_NAME.
        try:
            default_db = client.get_default_database()
            _db_name = default_db.name
            db = default_db
        except ConfigurationError:
            db = client[configured_db_name]

        _mongo_client = client
        _mongo_db = db
    except (ConfigurationError, PyMongoError, ValueError) as exc:
        _mongo_client = None
        _mongo_db = None
        _init_error = f"Failed to initialize MongoDB client: {exc}"
        app.logger.error(_init_error)


def get_db() -> Database:
    """Return the active PyMongo Database instance."""
    if _mongo_db is None:
        raise RuntimeError(_init_error or "MongoDB database is not initialized.")
    return _mongo_db


def check_db_connection() -> Tuple[bool, dict]:
    """Ping MongoDB and return connectivity status with diagnostic details."""
    if _mongo_client is None or _mongo_db is None:
        return False, {
            "status": "disconnected",
            "name": _db_name,
            "error": _init_error or "MongoDB client is not initialized.",
        }

    try:
        _mongo_client.admin.command("ping")
        return True, {
            "status": "connected",
            "name": _db_name,
        }
    except PyMongoError as exc:
        return False, {
            "status": "disconnected",
            "name": _db_name,
            "error": str(exc),
        }
