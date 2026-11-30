"""Standalone script to securely seed an admin user from environment variables."""

import os
import sys

from app import create_app
from app.services.admin_service import seed_admin_account


def main() -> int:
    app = create_app()
    email = os.getenv("ADMIN_EMAIL", "")
    password = os.getenv("ADMIN_PASSWORD", "")
    full_name = os.getenv("ADMIN_FULL_NAME", "BookLoop Admin")
    university = os.getenv("ADMIN_UNIVERSITY", "BookLoop Administration")

    with app.app_context():
        try:
            result = seed_admin_account(
                email=email,
                password=password,
                full_name=full_name,
                university=university,
            )
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1

    user = result["user"]
    print(
        f"Admin account {result['action']} successfully: "
        f"{user['email']} (role={user['role']}, id={user['id']})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
