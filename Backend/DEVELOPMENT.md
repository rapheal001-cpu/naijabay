# NaijaBay Backend Development Guide

This document is the development-oriented guide for the current Django backend. It reflects the live API structure and the frontend integration model used by the project today.

## Project goal

The backend provides the trusted, authenticated API surface that the NaijaBay frontend consumes. It is built around account workflows, product data, user profile data, notifications, marketplace media uploads, and the shared chat application layer.

## Current development environment

- Python runtime: use the project virtual environment in `Backend/venv`
- Django settings module: `NaijaBay.settings`
- Default database: SQLite for local development
- Frontend host expectation: `http://localhost:5173` during local Vite development
- Public tunnel support: Ngrok-friendly configuration is supported when the backend `.env` contains the matching host/origin values
- API base path: `/api/v1/`

## Recommended local setup

### 1. Create the environment

```powershell
cd C:\Users\HP\OneDrive\Desktop\Projects\NaijaBay\Backend
py -m venv venv
.\venv\Scripts\Activate.ps1
```

### 2. Install packages

```bash
pip install -r requirements.txt
```

### 3. Confirm the `.env` file

The backend ships with a `.env` file in the project root. For development, ensure the values below are present and that the `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, and `CORS_ALLOWED_ORIGINS` entries match the frontend origin you are actually using (`copy .env.example .env` to recreate it):

```env
ENVIRONMENT=development
SECRET_KEY=CHANGE_ME_GENERATE_A_NEW_DEVELOPMENT_SECRET
DEBUG=True
ALLOWED_HOSTS=127.0.0.1,localhost,your-ngrok-host
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://your-ngrok-host
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://your-ngrok-host
SITE_ID=1
TIME_ZONE=Africa/Lagos
LANGUAGE_CODE=en-us
DATABASE_URL=
```

### 4. Apply migrations

```bash
py manage.py migrate
```

### 5. Start the development server

```bash
py manage.py runserver 0.0.0.0:8000
```

## Important runtime notes

### API authentication model

The project is using the auth_kit authentication flow with cookie-based JWT integration. The client must be able to send and receive cookies from the API host for the session to behave correctly.

### Frontend integration contract

The frontend currently depends on these backend paths:

- `POST /api/v1/accounts/auth/login/`
- `POST /api/v1/accounts/auth/registration/`
- `GET /api/v1/accounts/auth/user/`
- `PUT /api/v1/accounts/auth/user/`
- `POST /api/v1/accounts/auth/password-reset/`
- `GET /api/v1/products/`
- `GET /api/v1/products/categories/`
- `POST /api/v1/products/create/`
- `POST /api/v1/products/create/images/`
- `GET /api/v1/products/detail/<slug>/`
- `POST /api/v1/core/toggle-favorite-product/<slug>/`
- `GET /api/v1/accounts/auth/notifications/`
- `POST /api/v1/core/mark-all-notifications-as-read/`

### Throttling configuration

All request-rate limits are centralized in the Django REST Framework settings and implemented through the project’s `NaijaBay/throttling.py` module. Current throttle scopes include:

- register
- verify_email
- resend_email_verification
- login
- logout
- password_change
- password_reset
- password_reset_confirm
- user_profile
- user_detail
- mark_all_notifications_read
- product
- create_product
- favorite_toggle

## App layout

### `accounts/`

Contains custom user model management, notifications, account serializers, account views, and auth URL registration.

### `products/`

Contains product models, serializer validation, product URL routing, and marketplace views.

### `core/`

Contains shared category/state/city models used by the product listing system.

### `chat/`

Contains the chat application module and its routing/views for message-related flows.

### `NaijaBay/`

Contains the main Django config, settings, REST framework configuration, and project-wide throttling and utility definitions.

## Uploads and background work

All media uploads go through one contract under `/api/v1/storage/media/uploads/`
(`initiate`, `part-url`, `parts`, `complete`, `abort`). Depending on
`MEDIA_STORAGE_BACKEND`, `initiate` returns `local`, `cloudinary`, or `s3`, and
the domain endpoints accept the returned object key (`image_key`, `video_key`,
`selfie_key`, `document_key`, `attachment_url`) instead of a file.

Content validation (`NaijaBay/upload_security.py`):

- Files are identified by **magic bytes**, not by filename or client-supplied
  `Content-Type`. A script renamed to `.mp4` is rejected.
- Images (product photos, avatars, store logo/banner, chat images) are decoded
  and re-encoded from pixels, dropping EXIF, comments and appended payloads.
- Video/audio uploads must start with a recognised MP4/MOV/WebM/MKV/MP3/M4A
  signature; head and tail are scanned for HTML/script/executable markers.
- KYC selfies/documents are image-only (5 MB cap) and pass through the same
  content inspection.
- Files received by the app server are stored under a UUID name via
  `NaijaBay.upload_security.upload_to()` on every media field.

Direct uploads bypass Django entirely. A Celery task,
`NaijaBay.tasks.verify_media_upload`, therefore runs on commit after a model is
saved, reads the stored bytes, and deletes objects whose real contents do not
match the declared purpose. **A worker must be running** for this to happen:

```bash
celery -A NaijaBay worker -l info
```

`CELERY_BROKER_URL` / `CELERY_RESULT_BACKEND` default to `REDIS_URL`. Set
`CELERY_TASK_ALWAYS_EAGER=True` only for local debugging (it runs tasks inline).

## Troubleshooting checklist

If the backend does not start correctly, verify the following:

- the virtual environment is active
- `requirements.txt` has been installed
- `.env` has valid values for `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, and CORS/CSRF host origins
- the `DATABASE_URL` setting is empty for the default SQLite path, or is properly set for PostgreSQL
- the frontend is pointed at the correct backend origin and the backend has been restarted after `.env` changes
- the browser is not hitting a stale host or a mismatched Ngrok URL

## Production-oriented notes

For production, the service should be moved to a proper environment where:

- `DEBUG=False`
- `ENVIRONMENT=production`
- secure `SECRET_KEY` and `ALLOWED_HOSTS` are provided
- CORS and CSRF origins are pinned to the deployed frontend domain(s)
- a managed database is used instead of SQLite
- static/media storage is configured and served correctly by a reverse proxy

## Useful commands

```bash
py manage.py makemigrations
py manage.py migrate
py manage.py createsuperuser
py manage.py collectstatic --noinput
py manage.py test
py manage.py runserver 0.0.0.0:8000
```
