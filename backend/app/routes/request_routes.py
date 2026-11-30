"""Exchange request routes: send, view sent/received, inspect, accept, reject."""

from flask import Blueprint, g, jsonify, request

from ..services.request_service import (
    RequestError,
    accept_request,
    get_received_requests,
    get_request_details,
    get_sent_requests,
    reject_request,
    send_exchange_request,
)
from ..utils.decorators import token_required

requests_bp = Blueprint("requests", __name__, url_prefix="/api/requests")


def _get_json_body() -> dict:
    """Parse JSON request body strictly, raising RequestError on invalid payload."""
    if not request.is_json:
        raise RequestError("Content-Type must be application/json.", status_code=400)
    data = request.get_json(silent=True)
    if data is None or not isinstance(data, dict):
        raise RequestError("Invalid or empty JSON request body.", status_code=400)
    return data


def _request_error_response(exc: RequestError):
    """Build structured JSON error response from RequestError."""
    body = {"status": "error", "message": exc.message}
    if exc.errors:
        body["errors"] = exc.errors
    return jsonify(body), exc.status_code


@requests_bp.post("")
@token_required
def create_request():
    """Send a Simple or Book-for-Book Exchange request."""
    try:
        payload = _get_json_body()
        created = send_exchange_request(
            requester_id=g.current_user["id"],
            raw_payload=payload,
        )
    except RequestError as exc:
        return _request_error_response(exc)

    return (
        jsonify(
            {
                "status": "ok",
                "message": "Exchange request sent successfully.",
                "request": created,
            }
        ),
        201,
    )


@requests_bp.get("/sent")
@token_required
def list_sent():
    """View outgoing requests sent by the authenticated student."""
    items = get_sent_requests(g.current_user["id"])
    return jsonify({"status": "ok", "count": len(items), "requests": items}), 200


@requests_bp.get("/received")
@token_required
def list_received():
    """View incoming requests for books owned by the authenticated student."""
    items = get_received_requests(g.current_user["id"])
    return jsonify({"status": "ok", "count": len(items), "requests": items}), 200


@requests_bp.get("/<request_id>")
@token_required
def get_single_request(request_id: str):
    """View details for a single exchange request (requester or owner only)."""
    try:
        item = get_request_details(
            request_id=request_id,
            current_user_id=g.current_user["id"],
        )
    except RequestError as exc:
        return _request_error_response(exc)

    return jsonify({"status": "ok", "request": item}), 200


@requests_bp.put("/<request_id>/accept")
@token_required
def accept_pending_request(request_id: str):
    """Accept a pending request (requested book's owner only)."""
    try:
        updated = accept_request(
            request_id=request_id,
            current_user_id=g.current_user["id"],
        )
    except RequestError as exc:
        return _request_error_response(exc)

    return (
        jsonify(
            {
                "status": "ok",
                "message": "Exchange request accepted.",
                "request": updated,
            }
        ),
        200,
    )


@requests_bp.put("/<request_id>/reject")
@token_required
def reject_pending_request(request_id: str):
    """Reject a pending request (requested book's owner only)."""
    try:
        updated = reject_request(
            request_id=request_id,
            current_user_id=g.current_user["id"],
        )
    except RequestError as exc:
        return _request_error_response(exc)

    return (
        jsonify(
            {
                "status": "ok",
                "message": "Exchange request rejected.",
                "request": updated,
            }
        ),
        200,
    )
