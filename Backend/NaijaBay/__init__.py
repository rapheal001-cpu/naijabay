"""NaijaBay project package.

Export the Celery app so ``celery -A NaijaBay worker`` and Django share it.
"""

from .celery import app as celery_app

__all__ = ("celery_app",)
