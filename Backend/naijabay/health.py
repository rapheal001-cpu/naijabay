"""Health check for load balancers: 200 only when the database and cache are reachable."""

from django.core.cache import cache
from django.db import connection
from django.shortcuts import render
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.cache import never_cache


@method_decorator(never_cache, name="dispatch")
class HealthCheckView(View):
    """Render NaijaBay service health status."""

    template_name = "health_check.html"

    def get(self, request):
        checks = {
            "database": self._check_database(),
            "cache": self._check_cache(),
        }
        healthy = all(checks.values())

        response = render(
            request,
            self.template_name,
            {
                "healthy": healthy,
                "checks": checks,
                "checked_at": timezone.now(),
            },
            status=200 if healthy else 503,
        )
        response["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response["Pragma"] = "no-cache"
        response["X-Robots-Tag"] = "noindex, nofollow"
        return response

    def _check_database(self):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
            return True
        except Exception:
            return False

    def _check_cache(self):
        try:
            cache.set("health:probe", "ok", timeout=5)
            return cache.get("health:probe") == "ok"
        except Exception:
            return False
