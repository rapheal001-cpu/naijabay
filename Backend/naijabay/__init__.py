"""naijabay project package.

Export the Celery app so ``celery -A naijabay worker`` and Django share it.
"""

from .celery import app as celery_app

__all__ = ("celery_app",)
