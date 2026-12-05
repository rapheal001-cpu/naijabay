"""Compatibility shim for drf-auth-kit social login's extra provider_id arg."""

from allauth.account.models import EmailAddress
from allauth.socialaccount.providers.openid_connect.views import OpenIDConnectOAuth2Adapter
from auth_kit.social.serializers import get_social_login_serializer
from auth_kit.social.views.connect import SocialConnectView
from auth_kit.social.views.login import SocialLoginView


def verify_social_email(user, social_login):
    """Mark a Google-verified email verified in allauth (AuthKit skips save_user())."""
    if getattr(social_login.account, "provider", "") != "google":
        return
    email = (user.email or "").strip().lower()
    if not email:
        return

    verified_emails = {
        (getattr(item, "email", "") or "").strip().lower()
        for item in (getattr(social_login, "email_addresses", None) or [])
        if getattr(item, "verified", False)
    }
    # Trust user.email only if listed among verified addresses (or none were supplied).
    if verified_emails and email not in verified_emails:
        return

    address, _ = EmailAddress.objects.get_or_create(
        user=user,
        email=email,
        defaults={"primary": True},
    )
    if not address.verified:
        address.verified = True
        address.save(update_fields=["verified"])


def get_verified_social_login_serializer(provider_name):
    """Build AuthKit's login serializer with email verification applied."""
    BaseSerializer = get_social_login_serializer(provider_name)

    class VerifiedSocialLoginSerializer(BaseSerializer):
        def handle_social_login(self, request, login):
            super().handle_social_login(request, login)
            verify_social_email(login.account.user, login)

    VerifiedSocialLoginSerializer.__name__ = BaseSerializer.__name__
    VerifiedSocialLoginSerializer.__qualname__ = BaseSerializer.__name__
    return VerifiedSocialLoginSerializer


def google_login_callback_url(request, view, social_app):
    """Return postmessage to match the GIS popup code flow's redirect_uri."""
    return "postmessage"


def _lenient_adapter(adapter_class):
    """Return an adapter class tolerant of auth_kit's extra provider_id arg."""
    if adapter_class is None or issubclass(adapter_class, OpenIDConnectOAuth2Adapter):
        return adapter_class
    if getattr(adapter_class, "_naijabay_lenient", False):
        return adapter_class

    class _CompatibleAdapter(adapter_class):
        _naijabay_lenient = True

        def __init__(self, request, provider_id=None):
            # provider_id is already a class attribute on plain OAuth2 adapters.
            super().__init__(request)

    _CompatibleAdapter.__name__ = getattr(adapter_class, "__name__", "OAuth2Adapter")
    _CompatibleAdapter.__qualname__ = _CompatibleAdapter.__name__
    return _CompatibleAdapter


class NaijaBaySocialLoginView(SocialLoginView):
    """Social login view that tolerates auth_kit's extra provider_id argument."""

    def get_serializer_class(self):
        self.adapter_class = _lenient_adapter(self.adapter_class)
        return super().get_serializer_class()


class NaijaBaySocialConnectView(SocialConnectView):
    """Social connect view that tolerates auth_kit's extra provider_id argument."""

    def get_serializer_class(self):
        self.adapter_class = _lenient_adapter(self.adapter_class)
        return super().get_serializer_class()
