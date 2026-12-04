"""Custom media storage backends.

Selectable per environment via ``MEDIA_STORAGE_BACKEND``:

* development: ``local`` (filesystem, default) or ``cloudinary``
* production:  ``s3`` (AWS/R2-compatible via custom endpoint) or ``cloudinary``
"""

import os

from cloudinary_storage.storage import RESOURCE_TYPES, MediaCloudinaryStorage
from django.core.files.storage import Storage


CONTENT_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".mkv": "video/x-matroska",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
}


class AutoResourceCloudinaryStorage(MediaCloudinaryStorage):
    """Stores media on Cloudinary with automatic resource-type detection."""

    RESOURCE_TYPE = RESOURCE_TYPES["IMAGE"]

    def _get_resource_type(self, name):
        extension = os.path.splitext(str(name).split("?", 1)[0])[1].lower()
        if extension in {".mp4", ".webm", ".mov", ".mkv", ".avi", ".m4v"}:
            return RESOURCE_TYPES["VIDEO"]
        if extension in {".pdf", ".zip", ".doc", ".docx", ".xls", ".xlsx", ".txt"}:
            return RESOURCE_TYPES["RAW"]
        return RESOURCE_TYPES["IMAGE"]


class S3MediaStorage(Storage):
    """S3 (or R2-compatible) media storage — lazy boto3 import keeps dev light.

    An explicit Content-Type is set on upload so a renamed script is never
    served as HTML from the media domain.
    """

    def __init__(self, *args, **kwargs):
        self.location = "media"
        super().__init__(*args, **kwargs)

    @property
    def bucket(self):
        return self._settings().AWS_STORAGE_BUCKET_NAME

    def _settings(self):
        from django.conf import settings

        return settings

    def _client(self):
        import boto3

        settings = self._settings()
        kwargs = {
            "region_name": getattr(settings, "AWS_S3_REGION_NAME", None),
        }
        if getattr(settings, "AWS_S3_ENDPOINT_URL", ""):
            kwargs["endpoint_url"] = settings.AWS_S3_ENDPOINT_URL
        if getattr(settings, "AWS_ACCESS_KEY_ID", ""):
            kwargs["aws_access_key_id"] = settings.AWS_ACCESS_KEY_ID
        if getattr(settings, "AWS_SECRET_ACCESS_KEY", ""):
            kwargs["aws_secret_access_key"] = settings.AWS_SECRET_ACCESS_KEY
        return boto3.client("s3", **kwargs)

    def _key(self, name):
        return f"media/{str(name).lstrip('/')}"

    def _save(self, name, content):
        content.seek(0)
        extension = os.path.splitext(str(name).split("?", 1)[0])[1].lower()
        extra = {"ContentType": CONTENT_TYPES.get(extension, "application/octet-stream")}
        self._client().upload_fileobj(
            content, self.bucket, self._key(name), ExtraArgs=extra
        )
        return name

    def _open(self, name, mode="rb"):
        from django.core.files import File

        obj = self._client().get_object(Bucket=self.bucket, Key=self._key(name))
        return File(obj["Body"])

    def exists(self, name):
        from botocore.exceptions import ClientError

        try:
            self._client().head_object(Bucket=self.bucket, Key=self._key(name))
            return True
        except ClientError:
            return False

    def delete(self, name):
        self._client().delete_object(Bucket=self.bucket, Key=self._key(name))

    def size(self, name):
        return self._client().head_object(Bucket=self.bucket, Key=self._key(name))[
            "ContentLength"
        ]

    def url(self, name):
        settings = self._settings()
        if getattr(settings, "AWS_S3_CUSTOM_DOMAIN", ""):
            return f"https://{settings.AWS_S3_CUSTOM_DOMAIN}/{self._key(name)}"
        region = getattr(settings, "AWS_S3_REGION_NAME", "us-east-1")
        return f"https://{self.bucket}.s3.{region}.amazonaws.com/{self._key(name)}"
