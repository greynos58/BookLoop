"""Health check endpoints for BookLoop API."""

from flask import Blueprint, jsonify
from ..utils.db import check_db_connection

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.get("/health")
def health_check():
    """Verify Flask server and MongoDB connectivity."""
    db_ok, db_info = check_db_connection()

    payload = {
        "status": "ok" if db_ok else "degraded",
        "service": "BookLoop API",
        "flask": "running",
        "database": db_info,
    }

    status_code = 200 if db_ok else 503
    return jsonify(payload), status_code
