"""BookLoop Flask application factory."""

from flask import Flask, jsonify
from pymongo.errors import PyMongoError
from werkzeug.exceptions import HTTPException

from .cli import register_cli_commands
from .config import Config
from .extensions import cors
from .routes import register_routes
from .utils.db import init_db


def create_app(config_class=Config) -> Flask:
    """Create and configure the BookLoop Flask application."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    cors.init_app(
        app,
        resources={
            r"/api/*": {
                "origins": app.config.get("CORS_ORIGINS", ["http://localhost:5173"]),
                "supports_credentials": True,
            }
        },
    )

    init_db(app)
    register_routes(app)
    register_error_handlers(app)
    register_cli_commands(app)

    return app


def register_error_handlers(app: Flask) -> None:
    """Register consistent JSON error handlers."""

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        return (
            jsonify(
                {
                    "status": "error",
                    "error": exc.name,
                    "message": exc.description,
                    "code": exc.code,
                }
            ),
            exc.code,
        )

    @app.errorhandler(PyMongoError)
    def handle_pymongo_error(exc: PyMongoError):
        app.logger.exception("Unhandled MongoDB error: %s", exc)
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Database Error",
                    "message": "A database error occurred while processing the request.",
                    "code": 503,
                }
            ),
            503,
        )

    @app.errorhandler(Exception)
    def handle_unexpected_error(exc: Exception):
        app.logger.exception("Unhandled server error: %s", exc)
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Internal Server Error",
                    "message": "An unexpected server error occurred.",
                    "code": 500,
                }
            ),
            500,
        )
