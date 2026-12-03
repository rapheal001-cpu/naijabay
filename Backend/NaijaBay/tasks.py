"""Background tasks for NaijaBay media verification."""

from __future__ import annotations

import io
import logging

from celery import shared_task
from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError

from .media import delete_media, media_exists, open_media, read_media_bytes, save_media_bytes
from .upload_security import (
    IMAGE_CONTENT_TYPES,
    VIDEO_CONTENT_TYPES,
    _contains_embedded_payload,
    sniff_media_type,
)

logger = logging.getLogger(__name__)

_SCAN_WINDOW = 8192
_SCRIPT_MARKERS = (b"<script", b"<!doctype html", b"<?php")
_EXEC_PREFIXES = (b"MZ", b"\x7fELF", b"#!", b"PK\x03\x04")


def _has_embedded_payload(data: bytes) -> bool:
    head = data[:_SCAN_WINDOW]
    tail = data[-_SCAN_WINDOW:] if len(data) > _SCAN_WINDOW else b""
    for prefix in _EXEC_PREFIXES:
        if head.startswith(prefix):
            return True
    window = (head + tail).lower()
    return any(marker in window for marker in _SCRIPT_MARKERS)


def _reencode_image_bytes(data: bytes, detected: str):
    image = Image.open(io.BytesIO(data))
    image.load()
    has_alpha = "A" in image.getbands() or "transparency" in image.info
    fmt = "PNG" if detected == "image/png" else "JPEG"
    mode = "RGBA" if fmt == "PNG" and has_alpha else "RGB"
    image = image.convert(mode)
    buffer = io.BytesIO()
    save_kwargs = {"optimize": True}
    if fmt == "JPEG":
        save_kwargs["quality"] = 85
    image.save(buffer, format=fmt, **save_kwargs)
    return buffer.getvalue()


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

    data = read_media_bytes(name)
    detected = sniff_media_type(data[:64])
    allowed = IMAGE_CONTENT_TYPES if spec["kind"] == "image" else VIDEO_CONTENT_TYPES
    if detected not in allowed:
        logger.warning(
            "verify_media_upload: rejecting %s for %s (detected=%s)",
            name,
            purpose,
            detected,
        )
        delete_media(name)
        return {"status": "rejected", "name": name, "detected": detected}

    if _has_embedded_payload(data):
        logger.warning(
            "verify_media_upload: rejecting %s for %s (embedded payload)",
            name,
            purpose,
        )
        delete_media(name)
        return {"status": "rejected", "name": name, "detected": detected}

    if spec["kind"] == "image":
        try:
            cleaned = _reencode_image_bytes(data, detected)
        except (UnidentifiedImageError, OSError, ValueError):
            logger.warning(
                "verify_media_upload: rejecting %s for %s (invalid image)",
                name,
                purpose,
            )
            delete_media(name)
            return {"status": "rejected", "name": name, "detected": detected}
        if cleaned != data:
            save_media_bytes(name, cleaned, restore=data)

    return {"status": "verified", "name": name, "detected": detected}
