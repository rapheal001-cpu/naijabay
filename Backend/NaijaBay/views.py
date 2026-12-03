"""Project-level views (health, public API docs)."""

from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from rest_framework.permissions import AllowAny


class PublicSchemaView(SpectacularAPIView):
    """OpenAPI schema, readable by anyone in every environment."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = []


class PublicSwaggerView(SpectacularSwaggerView):
    """Swagger UI, readable by anyone in every environment."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = []


class PublicRedocView(SpectacularRedocView):
    """ReDoc UI, readable by anyone in every environment."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = []
