"""Upload content validation and public docs tests."""

from io import BytesIO

from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from PIL import Image


class UploadSecurityTests(SimpleTestCase):
    def _png(self, tail=b""):
        buffer = BytesIO()
        Image.new("RGB", (4, 4), "red").save(buffer, format="PNG")
        return SimpleUploadedFile(
            "evil.png", buffer.getvalue() + tail, content_type="image/png"
        )

    def test_magic_bytes_win_over_filename_and_content_type(self):
        from .upload_security import sniff_media_type

        self.assertEqual(sniff_media_type(b"\x89PNG\r\n\x1a\nxxxx"), "image/png")
        self.assertEqual(sniff_media_type(b"\xff\xd8\xff\xe0xxxx"), "image/jpeg")
        self.assertEqual(sniff_media_type(b"\x00\x00\x00\x18ftypisom"), "video/mp4")
        self.assertEqual(sniff_media_type(b"\x1aE\xdf\xa3xxxx"), "video/webm")
        self.assertEqual(sniff_media_type(b"ID3\x03\x00\x00\x00"), "audio/mpeg")
        self.assertIsNone(sniff_media_type(b"<html><script>alert(1)</script>"))

    def test_image_with_appended_script_is_sanitized(self):
        from .media import validate_image_upload

        cleaned = validate_image_upload(
            self._png(b"<!--<script>alert(1)</script>-->"), label="Avatar"
        )
        self.assertEqual(Image.open(cleaned).size, (4, 4))
        self.assertNotIn(b"<script", cleaned.read())

    def test_script_renamed_to_mp4_is_rejected(self):
        from .media import validate_video_upload

        upload = SimpleUploadedFile(
            "ad.mp4",
            b"<html><script>alert(1)</script></html>" + b"0" * 64,
            content_type="video/mp4",
        )
        with self.assertRaises(ValidationError):
            validate_video_upload(upload, label="Video")

    def test_valid_video_and_audio_magic_accepted(self):
        from .media import validate_video_upload

        for name, data in (
            ("ad.mp4", b"\x00\x00\x00\x18ftypisom" + b"0" * 64),
            ("voice.webm", b"\x1aE\xdf\xa3" + b"0" * 64),
            ("song.mp3", b"ID3\x03\x00\x00\x00" + b"0" * 64),
        ):
            with self.subTest(name=name):
                validate_video_upload(
                    SimpleUploadedFile(name, data, content_type="application/octet-stream"),
                    label="Media",
                )

    def test_document_validation_blocks_scripts_and_non_images(self):
        from .media import validate_document_upload

        cleaned = validate_document_upload(self._png(), label="Document")
        self.assertEqual(Image.open(cleaned).size, (4, 4))

        with self.assertRaises(ValidationError):
            validate_document_upload(
                SimpleUploadedFile("id.png", b"<script>alert(1)</script>"),
                label="Document",
            )

    def test_uuid_storage_name_is_random_and_extension_safe(self):
        from .upload_security import uuid_upload_to

        first = uuid_upload_to(None, "my photo.PNG", prefix="products/images/")
        second = uuid_upload_to(None, "my photo.PNG", prefix="products/images/")
        self.assertNotEqual(first, second)
        self.assertTrue(first.startswith("products/images/"))
        self.assertTrue(first.endswith(".png"))
        self.assertNotIn("my photo", first)
        unsafe = uuid_upload_to(None, "payload.exe")
        self.assertNotIn(".", unsafe)


class VerifyMediaUploadTests(SimpleTestCase):
    def test_mismatched_direct_upload_is_deleted(self):
        import tempfile

        from django.core.files.base import ContentFile
        from django.core.files.storage import default_storage
        from django.test import override_settings

        from .tasks import verify_media_upload

        png = BytesIO()
        Image.new("RGB", (2, 2), "blue").save(png, format="PNG")
        with tempfile.TemporaryDirectory() as tmp:
            with override_settings(MEDIA_ROOT=tmp):
                good = "products/images/1/good.png"
                bad = "products/images/1/bad.png"
                default_storage.save(good, ContentFile(png.getvalue()))
                default_storage.save(bad, ContentFile(b"<html><script>x</script>"))

                self.assertEqual(
                    verify_media_upload(good, "product-image")["status"], "verified"
                )
                self.assertEqual(
                    verify_media_upload(bad, "product-image")["status"], "rejected"
                )
                self.assertFalse(default_storage.exists(bad))
                self.assertTrue(default_storage.exists(good))


class PublicApiDocsTests(SimpleTestCase):
    def test_docs_views_are_public_and_unthrottled(self):
        from rest_framework.permissions import AllowAny

        from .views import PublicRedocView, PublicSchemaView, PublicSwaggerView

        for view in (PublicSchemaView, PublicSwaggerView, PublicRedocView):
            self.assertEqual(view.permission_classes, [AllowAny])
            self.assertEqual(view.authentication_classes, [])
            self.assertEqual(view.throttle_classes, [])

    def test_anonymous_client_can_read_schema(self):
        from django.test import Client

        self.assertEqual(Client().get("/api/v1/schema/").status_code, 200)
