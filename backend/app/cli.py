"""Flask CLI commands for administrative setup."""

import os
import click
from flask import Flask

from .services.admin_service import seed_admin_account


def register_cli_commands(app: Flask) -> None:
    """Register custom Flask CLI commands."""

    @app.cli.command("seed-admin")
    def seed_admin_command():
        """Create or update the admin account from environment variables."""
        email = os.getenv("ADMIN_EMAIL", "")
        password = os.getenv("ADMIN_PASSWORD", "")
        full_name = os.getenv("ADMIN_FULL_NAME", "BookLoop Admin")
        university = os.getenv("ADMIN_UNIVERSITY", "BookLoop Administration")

        try:
            result = seed_admin_account(
                email=email,
                password=password,
                full_name=full_name,
                university=university,
            )
        except ValueError as exc:
            raise click.ClickException(str(exc))

        user = result["user"]
        click.echo(
            f"Admin account {result['action']}: {user['email']} (role={user['role']})"
        )
