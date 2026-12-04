"""Content inspection and safe storage names for marketplace uploads.

Extension and Content-Type checks alone are not enough: an attacker can rename
a script or an HTML polyglot to ``.png`` / ``.mp4``. This module inspects the
real bytes before a file is saved and rewrites images through Pillow so EXIF,
comments and appended payloads are discarded.
"""

from __future__ import annotations

import io
import logging
from functools import partial
from pathlib import Path
import uuid

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError

logger = logging.getLogger(__name__)

MAX_IMAGE_SIZE = 2 * 1024 * 1024
MAX_VIDEO_SIZE = 100 * 1024 * 1024
MAX_DOCUMENT_SIZE = 5 * 1024 * 1024

SAFE_EXTENSIONS = frozenset(
    {".jpg", ".jpeg", ".png", ".mp4", ".webm", ".mov", ".mkv", ".m4a", ".mp3"}
)

IMAGE_CONTENT_TYPES = frozenset({"image/jpeg", "image/jpg", "image/png"})
VIDEO_CONTENT_TYPES = frozenset(
    {
        "video/mp4",
        "video/webm",
        "video/quicktime",
        "video/x-matroska",
        "audio/webm",
        "audio/mp4",
        "audio/mpeg",
    }
)

_JPEG_PREFIX = b"\xff\xd8\xff"
_PNG_PREFIX = b"\x89PNG\r\n\x1a\n"
_EBML_PREFIX = b"\x1aE\xdf\xa3"
_FTYP_OFFSET = 4

_SCRIPT_MARKERS = (b"<script", b"<!doctype html", b"<?php")
_EXEC_PREFIXES = (b"MZ", b"\x7fELF", b"#!", b"PK\x03\x04")
_SCAN_WINDOW = 8192


def sniff_media_type(head: bytes) -> str | None:
    """Identify a file by its magic bytes, not by its name or Content-Type."""
    if head.startswith(_JPEG_PREFIX):
        return "image/jpeg"
    if head.startswith(_PNG_PREFIX):
        return "image/png"
    if head.startswith(b"ID3") or (
        len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xE0) == 0xE0
    ):
        return "audio/mpeg"
    if len(head) >= 12 and head[_FTYP_OFFSET:8] == b"ftyp":
        brand = head[8:12]
        if brand == b"qt  ":
            return "video/quicktime"
        if brand.startswith(b"M4A"):
            return "audio/mp4"
        return "video/mp4"
    if head.startswith(_EBML_PREFIX):
        # WebM and MKV share the EBML magic; both are accepted for media.
        return "video/webm"
    return None


def _read_prefix(value, length: int = 64) -> bytes:
    try:
        value.seek(0)
    except (AttributeError, OSError, ValueError):
        pass
    data = value.read(length) or b""
    try:
        value.seek(0)
    except (AttributeError, OSError, ValueError):
        pass
    return data


def _contains_embedded_payload(value) -> bool:
    """Look for HTML/script/executable markers in the head or tail of a file."""
    try:
        value.seek(0)
        head = value.read(_SCAN_WINDOW) or b""
        size = getattr(value, "size", 0) or len(head)
        tail = b""
        if size > _SCAN_WINDOW:
            value.seek(size - _SCAN_WINDOW)
            tail = value.read(_SCAN_WINDOW) or b""
        value.seek(0)
    except (AttributeError, OSError, ValueError):
        return False

    for prefix in _EXEC_PREFIXES:
        if head.startswith(prefix):
            return True
    window = (head + tail).lower()
    return any(marker in window for marker in _SCRIPT_MARKERS)


def _reencode_image(value, detected: str, label: str):
    """Rewrite an image from decoded pixels, dropping metadata/trailing data."""
    try:
        value.seek(0)
        image = Image.open(value)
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
        buffer.seek(0)
    except (UnidentifiedImageError, OSError, ValueError):
        raise ValidationError(f"{label} is not a valid image.") from None

    cleaned = ContentFile(buffer.getvalue(), name=value.name)
    cleaned.content_type = detected
    return cleaned


def validate_upload_content(value, *, kind: str, label: str):
    """Validate real file content; return the (possibly cleaned) file.

    ``kind`` is ``image``, ``video`` or ``document``. String values are
    direct-upload object keys which are verified once the bytes are in storage.
    """
    if value is None or isinstance(value, str):
        return value

    limit = {
        "image": MAX_IMAGE_SIZE,
        "video": MAX_VIDEO_SIZE,
        "document": MAX_DOCUMENT_SIZE,
    }.get(kind, MAX_IMAGE_SIZE)
    if getattr(value, "size", 0) > limit:
        raise ValidationError(f"{label} exceeds the allowed upload size.")

    detected = sniff_media_type(_read_prefix(value))

    if kind == "document":
        if detected not in IMAGE_CONTENT_TYPES:
            raise ValidationError(f"{label} must be a JPEG or PNG image.")
        value = _reencode_image(value, detected, label)
    elif kind == "image":
        if detected not in IMAGE_CONTENT_TYPES:
            raise ValidationError(f"{label} is not a valid JPEG or PNG image.")
        value = _reencode_image(value, detected, label)
    elif kind == "video":
        if detected not in VIDEO_CONTENT_TYPES:
            raise ValidationError(
                f"{label} is not a supported video or audio file."
            )

    if _contains_embedded_payload(value):
        raise ValidationError(f"{label} contains disallowed embedded content.")
    return value


def uuid_upload_to(instance, filename, prefix: str = "") -> str:
    """Generate a collision-resistant, extension-preserving storage name."""
    suffix = Path(str(filename or "")).suffix.lower()
    if suffix not in SAFE_EXTENSIONS:
        suffix = ""
    name = f"{uuid.uuid4().hex}{suffix}"
    return f"{prefix.strip('/')}/{name}" if prefix else name


def upload_to(prefix: str):
    """Return a Django ``upload_to`` callable for ``prefix``."""
    return partial(uuid_upload_to, prefix=prefix)
