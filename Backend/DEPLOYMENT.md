# NaijaBay Backend Deployment

This guide covers deploying the NaijaBay Django/Channels backend.

- **Small test / staging:** Render
- **Real production:** AWS (managed services) + Cloudflare (DNS/CDN/WAF/TLS edge)

> NaijaBay uses ASGI (`naijabay.asgi:application`) for HTTP + WebSockets (chat). Use Daphne/Uvicorn in production, not plain WSGI.

---

## 1) Before you deploy

### Required services
- PostgreSQL (production database)
- Redis (cache + Channels layer; required for real-time chat scaling)
- Media storage (`cloudinary` or `s3`; local is dev-only)
- Paystack account (test for staging, live for production)
- SMTP email provider
- Celery worker process (recommended/required for async tasks such as direct-upload media verification)

### Pre-deploy checks
```bash
cd Backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test
```

### Environment variables
Use `Backend/.env.example` and `ENV.md`.

Minimum production values:
```env
ENVIRONMENT=production
DEBUG=False
SECRET_KEY=<strong-random-secret>
ALLOWED_HOSTS=api.yourdomain.com
CSRF_TRUSTED_ORIGINS=https://app.yourdomain.com
CORS_ALLOWED_ORIGINS=https://app.yourdomain.com
FRONTEND_URL=https://app.yourdomain.com
DATABASE_URL=postgres://...
REDIS_URL=redis://...
MEDIA_STORAGE_BACKEND=cloudinary   # or s3
```

Also set Paystack, email, Cloudinary/S3, and delivery fee vars (see `ENV.md`).

---

## 2) Render (small test / staging)

### Recommended Render services
1. **Web Service** (Django/ASGI API)
2. **Background Worker** (Celery worker)
3. **Managed PostgreSQL**
4. **Managed Redis**

### Backend web service (Render)
- **Root Directory:** `Backend`
- **Runtime:** Python
- **Build Command:**
  ```bash
  ./build.sh
  ```
  (or `pip install -r requirements.txt && python manage.py collectstatic --no-input && python manage.py migrate`)
- **Start Command:**
  ```bash
  daphne -b 0.0.0.0 -p $PORT naijabay.asgi:application
  ```

### Celery worker (Render)
- **Root Directory:** `Backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:**
  ```bash
  celery -A naijabay worker -l info
  ```

### Render env vars
Set backend env vars in Render dashboard (same on web/worker where needed):
- Core: `ENVIRONMENT`, `DEBUG`, `SECRET_KEY`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `SITE_ID`, `TIME_ZONE`, `LANGUAGE_CODE`
- DB: `DATABASE_URL` (Render Postgres connection string)
- Redis: `REDIS_URL`
- Auth/JWT: `JWT_ACCESS_TOKEN_LIFETIME`, `JWT_REFRESH_TOKEN_LIFETIME`
- Email: `DEFAULT_FROM_EMAIL`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`
- Storage: `MEDIA_STORAGE_BACKEND`, Cloudinary/S3 vars
- Paystack: `PAYSTACK_SECRET_KEY`, `FRONTEND_URL`, `DELIVERY_FEE`

### Paystack webhook (Render)
- Configure Paystack webhook URL to your backend endpoint (e.g. `https://<your-render-api>/api/v1/payments/webhook/` or the exact path used by NaijaBay routes).
- Use **test** keys for staging.

### Render smoke test
- `GET /api/v1/` and admin/login as expected
- Register/login/profile
- Create listing + image upload
- Chat/WebSocket connection
- Cart/checkout/payment callback verification (test mode)
- Celery worker processes async media verification tasks

---

## 3) AWS + Cloudflare (real production)

### Target architecture
- **Cloudflare:** DNS, TLS edge, WAF/rate limiting, CDN
- **AWS ALB:** HTTPS load balancer to app
- **AWS ECS Fargate (recommended) or EC2:** backend web + worker services
- **AWS RDS PostgreSQL:** production database
- **AWS ElastiCache Redis:** cache + Channels layer
- **S3 (+ CloudFront) or Cloudinary:** media storage
- **Secrets Manager / SSM:** env secrets
- **CloudWatch (+ Sentry if added):** logs/monitoring

### Services to run
1. **API/ASGI web service** (Daphne)
2. **Celery worker service**

Use same code image/env vars.

### Step-by-step (AWS)

#### 3.1 Infrastructure
1. Create VPC (multi-AZ) with public/private subnets.
2. Security groups:
   - ALB: 443/80 from internet (or Cloudflare ranges)
   - App: from ALB only
   - RDS: 5432 from app only
   - Redis: 6379 from app only
3. Provision RDS PostgreSQL.
4. Provision ElastiCache Redis.

#### 3.2 Media storage
**Option A: Cloudinary**
- Set `MEDIA_STORAGE_BACKEND=cloudinary`
- Set `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET`
- Set signed `CLOUDINARY_UPLOAD_PRESET` (recommended)

**Option B: S3/R2-compatible**
- Set `MEDIA_STORAGE_BACKEND=s3`
- Set AWS bucket/region/credentials/endpoint/custom domain as needed
- Configure bucket CORS for web origin

#### 3.3 Deploy backend
Build/start commands:
```bash
pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate
```

Run migration as a one-off release step.

Web start:
```bash
daphne -b 0.0.0.0 -p 8000 naijabay.asgi:application
```

Worker start:
```bash
celery -A naijabay worker -l info
```

#### 3.4 ALB / domains
1. Create target group for API service.
2. Add HTTPS listener (443) with ACM cert for `api.yourdomain.com`.
3. HTTP -> HTTPS redirect.
4. Ensure WebSocket support/proper idle timeout.
5. Health check path: use a lightweight endpoint (or `/admin/login/` only internally; prefer a dedicated health endpoint if added).

#### 3.5 Production env vars
Set (examples):
```env
ENVIRONMENT=production
DEBUG=False
SECRET_KEY=<strong-random-secret>
ALLOWED_HOSTS=api.yourdomain.com
CSRF_TRUSTED_ORIGINS=https://app.yourdomain.com
CORS_ALLOWED_ORIGINS=https://app.yourdomain.com
FRONTEND_URL=https://app.yourdomain.com
DATABASE_URL=postgres://...
REDIS_URL=redis://...
MEDIA_STORAGE_BACKEND=cloudinary
PAYSTACK_SECRET_KEY=sk_live_...
```

### Cloudflare
1. DNS for `api.yourdomain.com` (and app domain) to AWS/hosting entrypoint.
2. SSL/TLS: **Full (strict)**.
3. WAF/rate-limit auth and sensitive endpoints.
4. Cache bypass for API routes and WebSockets.
5. Forward `X-Forwarded-Proto`/`X-Forwarded-For`.

### Paystack production
- Use `sk_live_...` key in production only.
- Configure live webhook URL to backend.
- Test callback flow and webhook delivery with real Paystack test/live modes as appropriate.

### Production checklist
- [ ] Migrations applied
- [ ] Static files collected
- [ ] PostgreSQL + Redis connected
- [ ] Celery worker running
- [ ] Media uploads work (direct upload + verification)
- [ ] WebSocket chat works through ALB/Cloudflare
- [ ] Paystack callback + webhook verified
- [ ] CORS/CSRF/allowed hosts match real domains
- [ ] Secrets stored securely (not in git)