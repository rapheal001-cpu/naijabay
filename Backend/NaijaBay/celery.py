import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "NaijaBay.settings")

app = Celery("NaijaBay")

app.config_from_object("django.conf:settings", namespace="CELERY")

app.autodiscover_tasks()
