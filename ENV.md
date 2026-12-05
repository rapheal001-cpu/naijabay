# NaijaBay Environment Variables Guide

This file explains where to get every environment variable used by NaijaBay and how to configure them for local development and production.

> Keep real secrets out of Git. Use `Backend/.env` for local development, `Backend/.env.production` for production, and `Frontend/Web/.env*` for public frontend values only.

## Files

- `Backend/.env.example` - safe template (no real secrets)
- `Backend/.env` - local development values (not committed)
- `Backend/.env.production` - production values (not committed)
- `Frontend/Web/.env.example` - safe frontend template
- `Frontend/Web/.env` - local frontend values
- `Frontend/Web/.env.production` - production frontend values

---

## Backend (`Backend/.env*`)

### Runtime / Core
- `ENVIRONMENT`
  - `development` loads `.env`; `production` loads `.env.production` (when process env sets `ENVIRONMENT=production`).
- `SECURE`
  - `False` locally, `True` in production (enables HTTPS/HSTS/secure cookies; production fails closed if not `True`).
- `DEBUG`
  - `True` locally, `False` in production.
- `SECRET_KEY`
  - Generate a strong random secret before production.
  - Python: `python -c "import secrets; print(secrets.token_urlsafe(50))"`
  - Or Django: `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"`

### Hosts / Origins
- `ALLOWED_HOSTS`
  - Comma-separated hostnames/domains (no scheme).
- `CSRF_TRUSTED_ORIGINS`
  - Full frontend origins with scheme (e.g. `https://naijabay.com`).
- `CORS_ALLOWED_ORIGINS`
  - Full frontend origins allowed to call the API.
- `SITE_ID`
  - Usually `1`.
- `TIME_ZONE`
  - Default `Africa/Lagos`.
- `LANGUAGE_CODE`
  - Default `en-us`.

### Development switches
- `DATABASE_BACKEND_DEVELOPMENT`
  - `local` = SQLite (`Backend/db.sqlite3`)
  - `postgres` = use `DATABASE_URL`
- `EMAIL_BACKEND_DEVELOPMENT`
  - `local` = console email backend (prints emails to terminal)
  - `smtp` = real SMTP settings

### Database
- `DATABASE_URL`
  - PostgreSQL connection string.
  - Local dev default (`DATABASE_BACKEND_DEVELOPMENT=local`): leave empty and NaijaBay uses SQLite.
  - Local/dev Postgres (`DATABASE_BACKEND_DEVELOPMENT=postgres`): set `DATABASE_URL`.
  - Production: set `DATABASE_URL` from your DB provider (Render Postgres, Railway, Neon, Supabase, AWS RDS, etc.).
  - Format: `postgresql://USER:PASSWORD@HOST:PORT/DBNAME`

### Auth / JWT
- `JWT_ACCESS_TOKEN_LIFETIME` - minutes.
- `JWT_REFRESH_TOKEN_LIFETIME` - days.

### Email
- `DEFAULT_FROM_EMAIL`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USE_TLS`
- `EMAIL_HOST_USER`
- `EMAIL_HOST_PASSWORD`

**Development behavior:**
- `EMAIL_BACKEND_DEVELOPMENT=local` -> console backend (no real email sent).
- `EMAIL_BACKEND_DEVELOPMENT=smtp` -> uses SMTP settings above.

**Gmail SMTP (if used):**
1. Enable 2-Step Verification on the Gmail account.
2. Create an App Password: https://myaccount.google.com/apppasswords
3. Use:
   - `EMAIL_HOST=smtp.gmail.com`
   - `EMAIL_PORT=587`
   - `EMAIL_USE_TLS=True`
   - `EMAIL_HOST_USER=your@gmail.com`
   - `EMAIL_HOST_PASSWORD=16-char-app-password`

For production, use real SMTP credentials. Consider a transactional email provider (Resend, SendGrid, Postmark, AWS SES, Mailgun).

### Media storage
- `MEDIA_STORAGE_BACKEND`
  - Development: `local` or `cloudinary`
  - Production/staging: `s3` or `cloudinary`

#### Cloudinary (direct uploads)
- `CLOUD_NAME`
- `CLOUD_API_KEY`
- `CLOUD_API_SECRET`
- `CLOUDINARY_UPLOAD_PRESET` (optional but recommended)

**Where to get Cloudinary credentials:**
1. Cloudinary Console/Dashboard: https://cloudinary.com/console
2. Copy:
   - Cloud name -> `CLOUD_NAME`
   - API Key -> `CLOUD_API_KEY`
   - API Secret -> `CLOUD_API_SECRET`

**How to create `CLOUDINARY_UPLOAD_PRESET`:**
1. In Cloudinary, go to **Settings** (gear icon) > **Upload**.
2. Under **Upload presets**, click **Add upload preset**.
3. Set:
   - **Upload preset name:** choose a clear name (e.g. `naijabay_signed_preset`) and put the exact same name in `CLOUDINARY_UPLOAD_PRESET`.
   - **Signing mode:** **Signed** (NaijaBay signs direct upload params server-side).
   - **Allowed formats / max file size:** set limits that match your policy (recommended so Cloudinary enforces real size limits on direct uploads).
4. Save the preset.
5. Set in env:
   - `CLOUDINARY_UPLOAD_PRESET=naijabay_signed_preset`

#### S3 / R2 (production)
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_STORAGE_BUCKET_NAME`
- `AWS_S3_REGION_NAME`
- `AWS_S3_ENDPOINT_URL` (for S3-compatible providers like R2; empty for AWS S3)
- `AWS_S3_CUSTOM_DOMAIN` (optional CDN/custom domain)

**Where to get them:**
1. AWS S3: https://console.aws.amazon.com/s3 (create bucket, set CORS/policy).
2. AWS IAM: https://console.aws.amazon.com/iam/ (create least-privilege access key).
3. For Cloudflare R2: create R2 bucket/token in Cloudflare dashboard and use R2 endpoint/credentials.

### Payments (Paystack)
- `PAYSTACK_SECRET_KEY`
  - Test: `sk_test_...`
  - Live: `sk_live_...`
- `FRONTEND_URL`
  - Public frontend URL used for payment redirects/callbacks.
- `DELIVERY_FEE`
  - Flat delivery fee in naira (`0` for free delivery).

**Where to get Paystack keys:**
1. Paystack Dashboard: https://dashboard.paystack.com/
2. Go to **Settings > API Keys & Webhooks**.
3. Copy the appropriate key:
   - Test Secret Key for development/testing
   - Live Secret Key for production
4. Set `PAYSTACK_SECRET_KEY` in backend env.
5. Configure webhook URL in Paystack dashboard to your backend webhook endpoint for production.
6. Use real live keys only in production, and test keys only in test/dev.

### Google Sign-In
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

**Where to get them:**
1. Go to Google Cloud Console: https://console.cloud.google.com/apis/credentials
2. Create/select a project.
3. Configure OAuth consent screen.
4. Create OAuth 2.0 Client ID (Web application).
5. Add authorized JavaScript origins (frontend URLs) and redirect URIs as required by your auth flow.
6. Copy the Client ID and Client Secret into backend env.
7. Put the same Client ID in `Frontend/Web/.env*` as `VITE_GOOGLE_CLIENT_ID`.

### Sentry (optional)
- `SENTRY_DSN`
- `SENTRY_RELEASE`
- `SENTRY_TRACES_SAMPLE_RATE`

**Where to get Sentry DSN:**
1. Sentry: https://sentry.io/
2. Create/select project (Django/Python backend).
3. Copy DSN from Project Settings > Client Keys (DSN).
4. Set `SENTRY_DSN` in backend and `VITE_SENTRY_DSN` in frontend (frontend DSN is public).
5. Set release/environment values to match deployment.

### Cache / WebSockets
- `REDIS_URL`
  - Empty in local dev can use in-memory fallbacks (depending on settings).
  - Production should use a real Redis instance.
  - Get from Redis provider (Upstash, Redis Cloud, Render, Railway, AWS ElastiCache, etc.).

---

## Frontend Web (`Frontend/Web/.env*`)

Frontend `VITE_*` values are **public** (bundled into browser JS). Never put secrets here.

- `VITE_BASE_URL`
  - Must end with `/api/v1` (same pattern as SkillStream).
  - Local dev: `http://localhost:8000/api/v1`
  - Production: your API URL + `/api/v1`, e.g. `https://api.naijabay.com/api/v1`
- `VITE_GOOGLE_CLIENT_ID`
  - Same Google OAuth Web client ID from Google Cloud Console.
- `VITE_SENTRY_DSN`
  - Public Sentry DSN for frontend project.
- `VITE_SENTRY_RELEASE`
  - Release label, e.g. `development` / `production`.

**Media host note (Cloudinary/S3):**
- NaijaBay currently does **not** use a `VITE_MEDIA_CDN_HOSTS` allowlist variable (unlike SkillStream). Media URLs come from backend/storage responses.
- Still, when configuring production storage, know your media hostname:

  **Cloudinary**
  - Default media host: `res.cloudinary.com`
  - Example media URL: `https://res.cloudinary.com/<your-cloud-name>/image/upload/...`
  - You get this from Cloudinary Console/Dashboard (your cloud name).

  **S3 / R2 custom domain (recommended)**
  - Use your custom media/CDN domain, e.g. `media.naijabay.com`
  - Set backend `AWS_S3_CUSTOM_DOMAIN=media.naijabay.com`
  - Get it from CloudFront distribution domain or your DNS CNAME/domain setup.

  **S3 direct bucket URL (no custom domain)**
  - Host is usually `<bucket-name>.s3.<region>.amazonaws.com`
  - Example: `naijabay-media-example.s3.us-east-1.amazonaws.com`
  - Get it from AWS S3 Console > bucket name + region (or the exact host shown in uploaded file URLs).

## Production checklist
- Use real production domains in `ALLOWED_HOSTS`, CORS/CSRF, and `FRONTEND_URL`.
- Use strong random `SECRET_KEY`.
- Set `DEBUG=False`.
- Set `SECURE=True` in production (HTTPS/TLS terminated at load balancer/proxy).
- Use PostgreSQL (`DATABASE_URL`) and Redis (`REDIS_URL`).
- Use real Paystack **live** secret key in production.
- Use real Cloudinary/S3 credentials and (recommended) a signed Cloudinary upload preset.
- Configure SMTP credentials.
- Configure Google OAuth credentials if using Google sign-in.
- Configure Sentry DSN/release if using error monitoring.
- Rotate any secrets exposed in chats/screenshots/logs.