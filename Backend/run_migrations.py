#!/usr/bin/env python
"""Generate and apply database migrations for NaijaBay local development."""

import os
import warnings

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "naijabay.settings")

warnings.filterwarnings(
    "ignore",
    message="DEBUG is enabled",
    category=RuntimeWarning,
)

import django

django.setup()

from django.core.management import call_command
from django.db import connection


def get_installed_app_names():
    """Get the names of all installed Django applications."""
    from django.apps import apps

    return sorted([ac.label for ac in apps.get_app_configs()])


def makemigrations_all():
    """Generate migrations for all apps that have changes."""
    print("=" * 60)
    print("Generating migrations for all installed applications")
    print("=" * 60)

    installed_apps = get_installed_app_names()

    local_app_labels = []
    for app_label in installed_apps:
        if app_label in (
            "django.contrib.admin",
            "django.contrib.auth",
            "django.contrib.contenttypes",
            "django.contrib.sessions",
            "django.contrib.messages",
            "django.contrib.staticfiles",
            "django.contrib.sites",
        ):
            continue
        local_app_labels.append(app_label)

    if not local_app_labels:
        print("No local Django applications found with models.")
        return True

    print(f"Found {len(local_app_labels)} local application(s):")
    for label in local_app_labels:
        print(f"  - {label}")

    any_created = False
    for app_label in local_app_labels:
        try:
            print(f"\n  Generating migrations for: {app_label}")
            result = call_command("makemigrations", app_label, verbosity=2)
            if result:
                any_created = True
        except Exception as e:
            print(f"  Note: No migrations needed for {app_label} (or error: {e})")

    if not any_created:
        print("\nNo migration changes detected for any application.")

    return True


def migrate_all():
    """Apply pending migrations to every configured database."""
    print("\n" + "=" * 60)
    print("Applying pending migrations")
    print("=" * 60)

    from django.conf import settings

    try:
        for alias in settings.DATABASES:
            print(f"\n--- database: {alias} ---")
            call_command("migrate", database=alias, verbosity=1)
        print("\nAll pending migrations applied successfully.")
    except Exception as e:
        print(f"\nError applying migrations: {e}")
        raise

    return True


def check_database():
    """Check the database connection and current migration status."""
    print("=" * 60)
    print("Checking database connection")
    print("=" * 60)

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        print("Database connection OK.")
    except Exception as e:
        print(f"Database connection failed: {e}")
        raise

    print("\nCurrent migration status:")
    try:
        call_command("showmigrations", verbosity=2)
    except Exception as e:
        print(f"Error showing migrations: {e}")


def main():
    """Main entry point: check database, generate migrations, and apply them."""
    print("NaijaBay Migration Manager")
    print(f"Backend directory: {BACKEND_DIR}")
    print(f"Project root: {PROJECT_ROOT}")
    print()

    check_database()
    print()
    makemigrations_all()
    print()
    migrate_all()

    print()
    print("=" * 60)
    print("Migration process completed")
    print("=" * 60)


if __name__ == "__main__":
    main()
