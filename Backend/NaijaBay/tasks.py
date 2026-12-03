"""Background tasks for NaijaBay media verification."""

from __future__ import annotations

import logging

from celery import shared_task

from .media import delete_media, media_exists, open_media
from .upload_security import (
    IMAGE_CONTENT_TYPES,
    VIDEO_CONTENT_TYPES,
    sniff_media_type,
)

logger = logging.getLogger(__name__)


@shared_task(
    name="NaijaBay.tasks.verify_media_upload",
    autoretry_for=(OSError,),
    retry_backoff=True,
    max_retries=3,
)
def verify_media_upload(name, purpose):
    """Verify bytes that landed via a direct (S3/Cloudinary) upload.

    Direct uploads never pass through Django, so this runs after the object is
    stored and removes objects whose real contents do not match the declared
    purpose. A script renamed to ``.mp4`` would otherwise be accepted purely
    on the strength of its filename.
    """
    from .media import UPLOAD_PURPOSES

    spec = UPLOAD_PURPOSES.get(purpose)
    if not spec or not media_exists(name):
        return {"status": "skipped", "name": name}

    with open_media(name) as handle:
        head = handle.read(64)
    detected = sniff_media_type(head)
    allowed = IMAGE_CONTENT_TYPES if spec["kind"] == "image" else VIDEO_CONTENT_TYPES
    if detected in allowed:
        return {"status": "verified", "name": name, "detected": detected}

    logger.warning(
        "verify_media_upload: rejecting %s for %s (detected=%s)",
        name,
        purpose,
        detected,
    )
    delete_media(name)
    return {"status": "rejected", "name": name, "detected": detected}
