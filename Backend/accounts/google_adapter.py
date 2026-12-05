import re
import uuid

from allauth.account.adapter import DefaultAccountAdapter
from allauth.account.models import EmailAddress
from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from django.conf import settings
from django.contrib.auth import get_user_model


class NaijaBaySocialAccountAdapter(DefaultSocialAccountAdapter):
    """Google social adapter: verifies email, blocks staff/inactive logins."""

    def get_app(self, request, provider, client_id=None):
        """Pick one SocialApp when a DB row and a settings APP both exist."""
        apps = self.list_apps(request, provider=provider, client_id=client_id)
        if len(apps) <= 1:
            return super().get_app(request, provider=provider, client_id=client_id)

        configured_client_id = (getattr(settings, "GOOGLE_CLIENT_ID", "") or "").strip()
        if configured_client_id:
            for app in apps:
                if (getattr(app, "client_id", "") or "").strip() == configured_client_id:
                    return app
        for app in apps:
            if getattr(app, "pk", None) is None:
                return app
        return apps[0]

    def populate_user(self, request, sociallogin, data):
        user = super().populate_user(request, sociallogin, data)
        email = (data.get("email") or "").strip().lower()
        if email:
            user.email = email

        # Username: <=15 chars, unique, alphanumeric (matches NaijaBay username rules).
        name = (data.get("name") or "").strip()
        given = (data.get("given_name") or data.get("first_name") or "").strip()
        family = (data.get("family_name") or data.get("last_name") or "").strip()
        if not getattr(user, "first_name", ""):
            user.first_name = (given or name or "")[:20]
        if not getattr(user, "last_name", ""):
            user.last_name = (family or "")[:20]

        base = (
            re.sub(r"[^a-z0-9]", "", (email.split("@")[0] or given or "user").lower())
            or "user"
        )[:15]
        user.username = self._unique_username(base)
        return user

    def _unique_username(self, base):
        base = (base or "user")[:15]
        User = get_user_model()
        if not User.objects.filter(username__iexact=base).exists():
            return base
        for _ in range(20):
            suffix = uuid.uuid4().hex[:4]
            candidate = (base[:11] + suffix)[:15]
            if not User.objects.filter(username__iexact=candidate).exists():
                return candidate
        return (base[:7] + uuid.uuid4().hex[:8])[:15]

    def save_user(self, request, sociallogin, form=None):
        user = super().save_user(request, sociallogin, form)
        # Google verifies email ownership; that is separate from seller verified badge.
        email = (user.email or "").strip().lower()
        if email:
            ea, _ = EmailAddress.objects.get_or_create(
                user=user,
                email=email,
                defaults={"verified": True, "primary": True},
            )
            if not ea.verified:
                ea.verified = True
                ea.save(update_fields=["verified"])
        return user

    def pre_social_login(self, request, sociallogin):
        if sociallogin.is_existing and getattr(sociallogin.user, "is_staff", False):
            raise ValueError("Staff can not perform this action. Please contact admin.")
        if sociallogin.is_existing and not getattr(sociallogin.user, "is_active", True):
            raise ValueError("This account is inactive. Please contact support.")

    def is_account_connector(self, request, sociallogin):
        return True

    def validate_connect(self, user, sociallogin):
        # Mirror login policy: staff and inactive accounts cannot sign in via Google.
        if user.is_staff:
            raise ValueError("Staff can not perform this action. Please contact admin.")
        if not user.is_active:
            raise ValueError("This account is inactive. Please contact support.")
        # Mandatory verified-email match (case-insensitive, normalized).
        acct_email = (user.email or "").strip().lower()
        google_emails = []
        for ea in getattr(sociallogin, "email_addresses", []) or []:
            addr = (getattr(ea, "email", "") or "").strip().lower()
            if addr and getattr(ea, "verified", False):
                google_emails.append(addr)
        if acct_email not in google_emails:
            raise ValueError("Google account email must match your current account email.")
        # Reject identities already linked to another user.
        from allauth.socialaccount.models import SocialAccount as _SA

        dup = (
            _SA.objects.filter(
                provider=sociallogin.account.provider,
                uid=sociallogin.account.uid,
            )
            .exclude(user=user)
            .exists()
        )
        if dup:
            raise ValueError("This Google account is already connected to another account.")


class NaijaBayAccountAdapter(DefaultAccountAdapter):
    """Represent the NaijaBay account adapter and trust Google-verified emails."""

    def is_email_verified(self, request, email):
        # Google-verified addresses count as verified.
        ea = EmailAddress.objects.filter(email__iexact=email, verified=True).first()
        return ea is not None
