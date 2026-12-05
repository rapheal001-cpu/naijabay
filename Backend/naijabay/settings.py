"""naijabay Django settings.

Organised in small sections with helpers so environment handling is consistent.
Behaviour matches the previous version: development defaults to SQLite, in-memory
cache/channels and local media; production switches each backend via env vars.
"""

from datetime import timedelta
from pathlib import Path
from urllib.parse import urlparse
import logging
import os

from decouple import config
from django.core.exceptions import ImproperlyConfigured
from django.templatetags.static import static



BASE_DIR = Path(__file__).resolve().parent.parent


def _load_env_file(candidate: Path) -> bool:
    """Load KEY=VALUE pairs without overriding the real process environment."""
    if not candidate.exists():
        return False
    for line in candidate.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, _, value = stripped.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)
    return True


def _load_env_files():
    """Production loads .env.production only; development loads .env."""
    base = Path(__file__).resolve().parent.parent
    if os.environ.get("ENVIRONMENT") == "production":
        if _load_env_file(base / ".env.production"):
            return
    _load_env_file(base / ".env")


_load_env_files()


def _csv(name: str, default: str = "") -> list[str]:
    """Comma-separated environment value -> trimmed, non-empty list."""
    return [item.strip() for item in config(name, default=default, cast=str).split(",") if item.strip()]


def _hostnames(values: list[str]) -> list[str]:
    """Accept either bare hostnames or full URLs in ALLOWED_HOSTS."""
    hosts = []
    for value in values:
        hostname = urlparse(value).hostname or value
        if hostname and hostname not in hosts:
            hosts.append(hostname)
    return hosts


def _secret_key() -> str:
    value = config("SECRET_KEY", default="", cast=str)
    placeholders = ("django-insecure", "CHANGE_ME", "YOUR_")
    if IS_PRODUCTION and (not value or any(p in value for p in placeholders)):
        raise ImproperlyConfigured("SECRET_KEY must be set to a secure value in production.")
    return value or "django-insecure-dev-only-key-change-in-production"



ENVIRONMENT = config("ENVIRONMENT", default="development", cast=str)
IS_PRODUCTION = ENVIRONMENT == "production"
SECURE = config("SECURE", cast=bool, default=False)

logger = logging.getLogger(__name__)

DEBUG = config("DEBUG", default=False, cast=bool)
if IS_PRODUCTION and DEBUG:
    raise ImproperlyConfigured("DEBUG must be False in production.")

SECRET_KEY = _secret_key()

ALLOWED_HOSTS = _hostnames(_csv("ALLOWED_HOSTS"))
if IS_PRODUCTION and not ALLOWED_HOSTS:
    raise ImproperlyConfigured("ALLOWED_HOSTS must be set in production.")
if not ALLOWED_HOSTS:
    ALLOWED_HOSTS = ["127.0.0.1", "localhost"] if DEBUG else []

CSRF_TRUSTED_ORIGINS = _csv("CSRF_TRUSTED_ORIGINS")
if DEBUG and not CSRF_TRUSTED_ORIGINS:
    CSRF_TRUSTED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

if IS_PRODUCTION and SECURE:
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_BROWSER_XSS_FILTER = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    X_FRAME_OPTIONS = "DENY"
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SESSION_COOKIE_SAMESITE = "None"
    CSRF_COOKIE_SAMESITE = "None"
    SECURE_REDIRECT_EXEMPT = [r"^/health/$"]
else:
    SECURE_SSL_REDIRECT = False
    SESSION_COOKIE_SECURE = False
    CSRF_COOKIE_SECURE = False
    SESSION_COOKIE_SAMESITE = "Lax"
    CSRF_COOKIE_SAMESITE = "Lax"

if IS_PRODUCTION and not SECURE:
    # Fail closed: production without SECURE would lose HTTPS redirect, HSTS and Secure cookies.
    raise ImproperlyConfigured(
        "SECURE must be True when ENVIRONMENT is 'production'. "
        "Set SECURE=True and terminate TLS at the load balancer."
    )

AUTH_USER_MODEL = "accounts.User"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"



INSTALLED_APPS = [
    # Unfold must precede django.contrib.admin so its templates override the defaults.
    "unfold",
    "unfold.contrib.filters",
    "unfold.contrib.forms",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.sites",
    "accounts.apps.AccountsConfig",
    "products.apps.ProductsConfig",
    "core.apps.CoreConfig",
    "messaging.apps.MessagingConfig",
    "orders.apps.OrdersConfig",
    "payments.apps.PaymentsConfig",
    "naijabay",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "axes",
    "allauth",
    "allauth.account",
    "allauth.socialaccount",
    "allauth.socialaccount.providers.google",
    "auth_kit",
    "drf_spectacular",
    "phonenumber_field",
    "django_filters",
    "cloudinary",
    "cloudinary_storage",
]

UNFOLD = {
    "SITE_TITLE": "NaijaBay Administration",
    "SITE_HEADER": "NaijaBay",
    "SITE_URL": "/",
    "SHOW_HISTORY": False,
    "SHOW_VIEW_ON_SITE": False,
    "SHOW_BACK_BUTTON": False,
    "BORDER_RADIUS": "8px",
    "COLORS": {
        "primary": {
            "50": "236 253 245",
            "100": "209 250 229",
            "200": "167 243 208",
            "300": "110 231 183",
            "400": "52 211 153",
            "500": "16 185 129",
            "600": "5 150 105",
            "700": "4 120 87",
            "800": "6 95 70",
            "900": "6 78 59",
            "950": "2 44 34",
        },
    },
}

AUTHENTICATION_BACKENDS = [
    "axes.backends.AxesStandaloneBackend",
    "django.contrib.auth.backends.ModelBackend",
    "allauth.account.auth_backends.AuthenticationBackend",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "naijabay.middleware.SecurityHeadersMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "naijabay.middleware.OwnerOnlyDjangoAdminMiddleware",
    "allauth.account.middleware.AccountMiddleware",
    "naijabay.middleware.TrustedOriginMiddleware",
    "naijabay.middleware.CsrfGuardMiddleware",
    "axes.middleware.AxesMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

SITE_ID = config("SITE_ID", default=1, cast=int)



CORS_ALLOWED_ORIGINS = _csv("CORS_ALLOWED_ORIGINS")
if DEBUG and not CORS_ALLOWED_ORIGINS:
    CORS_ALLOWED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "x-csrftoken",
    "x-requested-with",
]



ROOT_URLCONF = "naijabay.urls"
ASGI_APPLICATION = "naijabay.asgi.application"
WSGI_APPLICATION = "naijabay.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "django.template.context_processors.media",
                "django.template.context_processors.static",
            ],
        },
    },
]



if IS_PRODUCTION:
    DATABASE_URL = config("DATABASE_URL", default=None)
    if not DATABASE_URL or "CHANGE_ME" in DATABASE_URL:
        raise ImproperlyConfigured("DATABASE_URL must be set in production.")
    import dj_database_url

    DATABASES = {
        "default": dj_database_url.config(
            default=DATABASE_URL, conn_max_age=600, conn_health_checks=True
        )
    }
elif ENVIRONMENT in ("development", "test", "testing", "staging"):
    DATABASE_BACKEND_DEVELOPMENT = config(
        "DATABASE_BACKEND_DEVELOPMENT", cast=str, default="local"
    )

    if DATABASE_BACKEND_DEVELOPMENT == "postgres":
        _dev_db_url = config("DATABASE_URL", cast=str, default="")
        if not _dev_db_url.strip():
            raise ImproperlyConfigured(
                "DATABASE_URL is required when DATABASE_BACKEND_DEVELOPMENT=postgres."
            )
        import dj_database_url

        DATABASES = {
            "default": dj_database_url.parse(
                _dev_db_url,
                conn_max_age=0,
                conn_health_checks=False,
            )
        }
    elif DATABASE_BACKEND_DEVELOPMENT == "local":
        DATABASES = {
            "default": {
                "ENGINE": "django.db.backends.sqlite3",
                "NAME": BASE_DIR / "db.sqlite3",
            }
        }
    else:
        raise ImproperlyConfigured(
            "DATABASE_BACKEND_DEVELOPMENT must be 'local' or 'postgres'."
        )
else:
    raise ImproperlyConfigured(f"Unknown ENVIRONMENT value: {ENVIRONMENT!r}.")



AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 8},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = config("LANGUAGE_CODE", default="en-us", cast=str)
TIME_ZONE = config("TIME_ZONE", default="Africa/Lagos", cast=str)
USE_I18N = True
USE_TZ = True

SESSION_COOKIE_AGE = 1209600  # 2 weeks
SESSION_EXPIRE_AT_BROWSER_CLOSE = False
APPEND_SLASH = True



STATIC_URL = "/static/"
STATICFILES_DIRS = (
    [os.path.join(BASE_DIR, "static")]
    if os.path.exists(os.path.join(BASE_DIR, "static"))
    else []
)
STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "mediafiles"

MEDIA_STORAGE_BACKEND = config(
    "MEDIA_STORAGE_BACKEND",
    cast=str,
    default="local" if ENVIRONMENT == "development" else "cloudinary",
)
MEDIA_STORAGE_BACKENDS = {
    "development": {"local", "cloudinary"},
    "production": {"s3", "cloudinary"},
    "staging": {"s3", "cloudinary"},
}
ALLOWED_MEDIA_STORAGES = MEDIA_STORAGE_BACKENDS.get(
    ENVIRONMENT, MEDIA_STORAGE_BACKENDS["production"]
)
if MEDIA_STORAGE_BACKEND not in ALLOWED_MEDIA_STORAGES:
    raise ImproperlyConfigured(
        f"MEDIA_STORAGE_BACKEND={MEDIA_STORAGE_BACKEND!r} is not allowed for "
        f"ENVIRONMENT={ENVIRONMENT!r}. Allowed: {sorted(ALLOWED_MEDIA_STORAGES)}."
    )

AWS_ACCESS_KEY_ID = config("AWS_ACCESS_KEY_ID", cast=str, default="")
AWS_SECRET_ACCESS_KEY = config("AWS_SECRET_ACCESS_KEY", cast=str, default="")
AWS_STORAGE_BUCKET_NAME = config("AWS_STORAGE_BUCKET_NAME", cast=str, default="")
AWS_S3_REGION_NAME = config("AWS_S3_REGION_NAME", cast=str, default="us-east-1")
AWS_S3_ENDPOINT_URL = config("AWS_S3_ENDPOINT_URL", cast=str, default="")
AWS_S3_CUSTOM_DOMAIN = config("AWS_S3_CUSTOM_DOMAIN", cast=str, default="")

if MEDIA_STORAGE_BACKEND == "local":
    MEDIA_BACKEND = "django.core.files.storage.FileSystemStorage"
elif MEDIA_STORAGE_BACKEND == "s3":
    if not AWS_STORAGE_BUCKET_NAME:
        raise ImproperlyConfigured("AWS_STORAGE_BUCKET_NAME is required for S3 storage.")
    MEDIA_BACKEND = "naijabay.storage.S3MediaStorage"
else:  # cloudinary
    MEDIA_BACKEND = "naijabay.storage.AutoResourceCloudinaryStorage"
    CLOUDINARY_STORAGE = {
        "CLOUD_NAME": config("CLOUD_NAME", default=""),
        "API_KEY": config("CLOUD_API_KEY", default=""),
        "API_SECRET": config("CLOUD_API_SECRET", default=""),
    }

CLOUDINARY_UPLOAD_PRESET = config("CLOUDINARY_UPLOAD_PRESET", default="", cast=str)

STORAGES = {
    "default": {"BACKEND": MEDIA_BACKEND},
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"
    },
}



REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"]
    + (["rest_framework.renderers.BrowsableAPIRenderer"] if DEBUG else []),
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "auth_kit.authentication.JWTCookieAuthentication"
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_THROTTLE_RATES": {
        "register": "1000/day",
        "verify_email": "1000/day",
        "resend_email_verification": "1000/day",
        "login": "100/day",
        "logout": "1000/day",
        "password_change": "1000/day",
        "password_reset": "1000/day",
        "password_reset_confirm": "1000/day",
        "user_profile": "1000/day",
        "user_detail": "1000/hour",
        "mark_all_notifications_read": "1000/day",
        "product": "100/hour",
        "create_product": "100/day",
        "favorite_toggle": "500/hour",
        "follow_toggle": "500/hour",
        "store": "100/day",
        "message": "1000/hour",
        "conversation": "300/hour",
        "report": "50/day",
        "cart": "2000/day",
        "checkout": "200/day",
        "order": "2000/day",
        "boost": "200/day",
        "payment_verify": "1000/day",
    },
}

SPECTACULAR_SETTINGS = {
    "TITLE": "NaijaBay API",
    "DESCRIPTION": "naijabay Marketplace API — accounts, products, orders and payments.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": True,
    "SCHEMA_PATH_PREFIX": "/api/v1",
    "SERVE_PERMISSIONS": ["rest_framework.permissions.AllowAny"],
    "SERVE_AUTHENTICATION": ["auth_kit.authentication.JWTCookieAuthentication"],
    "CONTACT": {
        "name": "NaijaBay Support",
        "email": config("DEFAULT_FROM_EMAIL", default="support@naijabay.local", cast=str),
    },
    "LICENSE": {"name": "Proprietary"},
    "TAGS": [
        {"name": "Authentication", "description": "Register, login, password and verification."},
        {"name": "User", "description": "Profile, notifications and social endpoints."},
        {"name": "Products", "description": "Products, categories and attributes."},
        {"name": "Store", "description": "Store creation and management."},
        {"name": "Core", "description": "Favorites, follows and utilities."},
        {"name": "Messaging", "description": "Buyer and seller conversations."},
        {"name": "Feedback", "description": "Seller feedback and appeals."},
        {"name": "Safe Deal", "description": "Escrow-style order lifecycle."},
        {"name": "Verification", "description": "Verified ID (KYC) endpoints."},
        {"name": "Documentation", "description": "Swagger and ReDoc."},
    ],
    "SWAGGER_UI_SETTINGS": {
        "defaultModelsExpandDepth": -1,
        "docExpansion": "none",
        "persistAuthorization": True,
        "deepLinking": True,
        "withCredentials": True,
    },
    "APPEND_COMPONENTS": {
        "securitySchemes": {
            "cookieAuth": {"type": "apiKey", "in": "cookie", "name": "access"}
        }
    },
    "SECURITY": [{"cookieAuth": []}],
    "COMPONENT_SPLIT_REQUEST": True,
}



SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(
        minutes=config("JWT_ACCESS_TOKEN_LIFETIME", default=15, cast=int)
    ),
    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=config("JWT_REFRESH_TOKEN_LIFETIME", default=1, cast=int)
    ),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
    "ALGORITHM": "HS256",
    "SIGNING_KEY": SECRET_KEY,
}

ACCOUNT_EMAIL_VERIFICATION = "mandatory"
ACCOUNT_SIGNUP_FIELDS = ["email*", "username*", "password1*", "password2*"]
ACCOUNT_LOGIN_METHODS = {"email"}

# Google social auth (AuthKit + Allauth). Credentials come from env only.
GOOGLE_CLIENT_ID = config("GOOGLE_CLIENT_ID", cast=str, default="")
GOOGLE_CLIENT_SECRET = config("GOOGLE_CLIENT_SECRET", cast=str, default="")
SOCIALACCOUNT_PROVIDERS = {
    "google": {
        "APP": {
            "client_id": GOOGLE_CLIENT_ID,
            "secret": GOOGLE_CLIENT_SECRET,
            "key": "",
        },
        "SCOPE": ["profile", "email"],
        "AUTH_PARAMS": {"access_type": "online"},
    }
}
ACCOUNT_ADAPTER = "accounts.google_adapter.NaijaBayAccountAdapter"
SOCIALACCOUNT_ADAPTER = "accounts.google_adapter.NaijaBaySocialAccountAdapter"

AUTH_KIT = {
    "AUTH_TYPE": "jwt",
    "USE_AUTH_COOKIE": True,
    "AUTH_COOKIE_SECURE": IS_PRODUCTION and SECURE,
    "AUTH_COOKIE_HTTP_ONLY": True,
    "AUTH_COOKIE_SAMESITE": "None" if (IS_PRODUCTION and SECURE) else "Lax",
    "AUTH_JWT_COOKIE_NAME": "access",
    "AUTH_JWT_REFRESH_COOKIE_NAME": "refresh",
    "REGISTER_SERIALIZER": "accounts.serializers.registration.CustomRegisterSerializer",
    "REGISTER_VIEW": "accounts.views.CustomRegisterView",
    "VERIFY_EMAIL_VIEW": "accounts.views.CustomVerifyEmailView",
    "RESEND_EMAIL_VERIFICATION_VIEW": "accounts.views.CustomResendEmailVerificationView",
    "FRONTEND_BASE_URL": config("FRONTEND_URL", default="http://localhost:5173", cast=str).strip(),
    "REGISTER_EMAIL_CONFIRM_PATH": "/verify-email",
    "GET_EMAIL_VERIFICATION_URL_FUNC": "auth_kit.views.registration.get_email_verification_url",
    "SEND_VERIFY_EMAIL_FUNC": "auth_kit.views.registration.send_verify_email",
    "POST_SIGNUP_FUNC": "auth_kit.views.registration.default_post_signup",
    "LOGIN_REQUEST_SERIALIZER": "auth_kit.serializers.login_factors.LoginRequestSerializer",
    "LOGIN_RESPONSE_SERIALIZER": "auth_kit.serializers.login_factors.BaseLoginResponseSerializer",
    "LOGIN_SERIALIZER_FACTORY": "auth_kit.serializers.login.get_login_serializer",
    "LOGIN_VIEW": "accounts.views.CustomLoginView",
    "LOGOUT_SERIALIZER": "auth_kit.serializers.logout.AuthKitLogoutSerializer",
    "LOGOUT_VIEW": "accounts.views.CustomLogoutView",
    "USER_SERIALIZER": "accounts.serializers.user.CustomUserSerializer",
    "USER_VIEW": "accounts.views.CustomUserView",
    "PASSWORD_CHANGE_SERIALIZER": "auth_kit.serializers.PasswordChangeSerializer",
    "PASSWORD_CHANGE_VIEW": "accounts.views.CustomPasswordChangeView",
    "PASSWORD_RESET_SERIALIZER": "auth_kit.serializers.PasswordResetSerializer",
    "PASSWORD_RESET_VIEW": "accounts.views.CustomPasswordResetView",
    "PASSWORD_RESET_CONFIRM_SERIALIZER": "auth_kit.serializers.PasswordResetConfirmSerializer",
    "PASSWORD_RESET_CONFIRM_VIEW": "accounts.views.CustomPasswordResetConfirmView",
    "PASSWORD_RESET_CONFIRM_PATH": None,
    "PASSWORD_RESET_URL_GENERATOR": "auth_kit.forms.password_reset_url_generator",
    "SEND_PASSWORD_RESET_EMAIL_FUNC": "auth_kit.forms.send_password_reset_email",
    "OLD_PASSWORD_FIELD_ENABLED": True,
    "PASSWORD_RESET_PREVENT_ENUMERATION": True,
    "JWT_TOKEN_CLAIMS_SERIALIZER": "rest_framework_simplejwt.serializers.TokenObtainPairSerializer",
    "JWT_REFRESH_VIEW": "auth_kit.views.jwt.RefreshViewWithCookieSupport",
    "SOCIAL_LOGIN_AUTH_TYPE": "code",
    "SOCIAL_LOGIN_VIEW": "accounts.social_views.NaijaBaySocialLoginView",
    "SOCIAL_CONNECT_VIEW": "accounts.social_views.NaijaBaySocialConnectView",
    "SOCIAL_LOGIN_CALLBACK_URL_GENERATOR": "accounts.social_views.google_login_callback_url",
    "SOCIAL_LOGIN_SERIALIZER_FACTORY": "accounts.social_views.get_verified_social_login_serializer",
    "SOCIAL_LOGIN_AUTO_CONNECT_BY_EMAIL": True,
    "SOCIAL_HIDE_AUTH_ERROR_DETAILS": True,
}

AXES_FAILURE_LIMIT = 5
AXES_COOLOFF_TIME = timedelta(minutes=30)
AXES_LOCK_OUT_AT_FAILURE = False
AXES_COOLOFF_MODE = "immediately"



DEFAULT_FROM_EMAIL = config("DEFAULT_FROM_EMAIL", default="noreply@naijabay.com", cast=str)

if IS_PRODUCTION:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_HOST = config("EMAIL_HOST", cast=str)
    EMAIL_PORT = config("EMAIL_PORT", cast=int, default=587)
    EMAIL_USE_TLS = config("EMAIL_USE_TLS", cast=bool, default=True)
    EMAIL_HOST_USER = config("EMAIL_HOST_USER", cast=str)
    EMAIL_HOST_PASSWORD = config("EMAIL_HOST_PASSWORD", cast=str)
else:
    EMAIL_BACKEND_DEVELOPMENT = config(
        "EMAIL_BACKEND_DEVELOPMENT", cast=str, default="local"
    )

    if EMAIL_BACKEND_DEVELOPMENT == "smtp":
        EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
        EMAIL_HOST = config("EMAIL_HOST", cast=str, default="smtp.example.com")
        EMAIL_PORT = config("EMAIL_PORT", cast=int, default=587)
        EMAIL_USE_TLS = config("EMAIL_USE_TLS", cast=bool, default=True)
        EMAIL_HOST_USER = config("EMAIL_HOST_USER", cast=str, default="")
        EMAIL_HOST_PASSWORD = config("EMAIL_HOST_PASSWORD", cast=str, default="")
    elif EMAIL_BACKEND_DEVELOPMENT == "local":
        EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
    else:
        raise ImproperlyConfigured(
            "EMAIL_BACKEND_DEVELOPMENT must be 'local' or 'smtp'."
        )

PHONENUMBER_DEFAULT_REGION = "NG"

PAYSTACK_SECRET_KEY = config("PAYSTACK_SECRET_KEY", default="", cast=str).strip()
FRONTEND_URL = config("FRONTEND_URL", default="http://localhost:5173", cast=str).strip()
DELIVERY_FEE = config("DELIVERY_FEE", default=0, cast=int)
if IS_PRODUCTION and not PAYSTACK_SECRET_KEY:
    raise ImproperlyConfigured("PAYSTACK_SECRET_KEY must be set in production.")



# Error tracking via Sentry; inactive until SENTRY_DSN is set.
SENTRY_DSN = config("SENTRY_DSN", cast=str, default="")
if SENTRY_DSN.startswith("http"):
    import sentry_sdk
    from sentry_sdk.integrations.django import DjangoIntegration
    from sentry_sdk.integrations.logging import LoggingIntegration

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        environment=ENVIRONMENT,
        release=config("SENTRY_RELEASE", cast=str, default=""),
        integrations=[
            DjangoIntegration(),
            LoggingIntegration(level=None, event_level=None),
        ],
        traces_sample_rate=float(config("SENTRY_TRACES_SAMPLE_RATE", default="0.1")),
        send_default_pii=False,
    )

LOGS_DIR = os.path.join(BASE_DIR, "logs")
os.makedirs(LOGS_DIR, exist_ok=True)

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{levelname} {asctime} {module} {process:d} {thread:d} {message}",
            "style": "{",
        },
        "simple": {"format": "{levelname} {asctime} {message}", "style": "{"},
    },
    "filters": {
        "require_debug_true": {"()": "django.utils.log.RequireDebugTrue"},
        "require_debug_false": {"()": "django.utils.log.RequireDebugFalse"},
    },
    "handlers": {
        "console": {
            "level": "INFO",
            "class": "logging.StreamHandler",
            "formatter": "simple",
        },
        "file": {
            "level": "INFO",
            "class": "logging.handlers.RotatingFileHandler",
            "filename": os.path.join(LOGS_DIR, "naijabay.log"),
            "maxBytes": 1024 * 1024 * 10,
            "backupCount": 5,
            "formatter": "verbose",
        },
        "mail_admins": {
            "level": "ERROR",
            "class": "django.utils.log.AdminEmailHandler",
            "filters": ["require_debug_false"],
        },
    },
    "loggers": {
        name: {"handlers": ["console", "file"], "level": "INFO", "propagate": False}
        for name in (
            "django", "products", "accounts", "chat", "orders", "payments", "messaging"
        )
    },
}



REDIS_URL = config("REDIS_URL", cast=str, default="redis://127.0.0.1:6379/0")

# Celery uses Redis for both the broker and task results. Post-upload media
# verification is queued on commit, so a worker must be running for it to run.
CELERY_BROKER_URL = config("CELERY_BROKER_URL", cast=str, default=REDIS_URL)
CELERY_RESULT_BACKEND = config("CELERY_RESULT_BACKEND", cast=str, default=REDIS_URL)
CELERY_TASK_ALWAYS_EAGER = config("CELERY_TASK_ALWAYS_EAGER", cast=bool, default=False)
CELERY_TASK_ACKS_LATE = True

if IS_PRODUCTION:
    CACHES = {
        "default": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {
                "CLIENT_CLASS": "django_redis.client.DefaultClient",
                "SOCKET_CONNECT_TIMEOUT": 3,
                "SOCKET_TIMEOUT": 5,
            },
            "KEY_PREFIX": "naijabay",
            "TIMEOUT": 60 * 30,
        }
    }
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {
                "hosts": [
                    {
                        "address": REDIS_URL,
                        "socket_connect_timeout": 5,
                        "socket_timeout": 20,
                        "socket_keepalive": True,
                        "health_check_interval": 25,
                    }
                ],
            },
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "naijabay-cache",
        }
    }
    CHANNEL_LAYERS = {
        "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
    }
