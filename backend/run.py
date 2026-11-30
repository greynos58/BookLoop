"""Entry point for running the BookLoop Flask backend."""

from app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=app.config.get("PORT", 5000),
        debug=app.config.get("DEBUG", True),
    )
