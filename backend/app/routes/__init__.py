"""Blueprint registration package."""

from .admin_routes import admin_bp
from .auth_routes import auth_bp
from .book_routes import books_bp
from .health_routes import health_bp
from .request_routes import requests_bp


def register_routes(app) -> None:
    """Register all active API blueprints."""
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(books_bp)
    app.register_blueprint(requests_bp)
    app.register_blueprint(admin_bp)
