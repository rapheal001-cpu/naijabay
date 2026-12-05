# NaijaBay Web Deployment

This guide covers deploying the NaijaBay React (Vite) web app (`Frontend/Web`).

- **Small test / staging:** Render Static Site
- **Real production:** AWS (S3 + CloudFront) + Cloudflare (DNS/WAF/TLS/cache)

---

## 1) Before you deploy

### App type
- Vite React SPA
- Build output: `dist/`
- Build command: `npm run build`
- Test command: `npm test`

### Required backend config
Set the API base URL at build time:
```env
VITE_BASE_URL=https://api.yourdomain.com
```

The backend must allow the web origin:
- `ALLOWED_HOSTS` includes API domain
- `CORS_ALLOWED_ORIGINS` includes `https://app.yourdomain.com`
- `CSRF_TRUSTED_ORIGINS` includes `https://app.yourdomain.com`
- `FRONTEND_URL=https://app.yourdomain.com` (used by payment redirects/callback flows)

> Vite inlines `VITE_*` values at build time. Rebuild after changing them. Never put secrets in frontend env files.

---

## 2) Render (small test / staging)

### Render Static Site settings
- **Root Directory:** `Frontend/Web`
- **Build Command:**
  ```bash
  npm install && npm run build
  ```
- **Publish Directory:** `dist`

### Render env vars
- `VITE_BASE_URL=https://<your-backend-domain>`

### SPA rewrite (required)
Configure rewrite:
- Source: `/*`
- Destination: `/index.html`
- Action: Rewrite

This is required for routes like `/products`, `/sell`, `/profile`, `/product/detail/:slug`, `/cart`, `/checkout`, `/orders`, `/messages`, etc.

### Smoke test
- Home/products load
- Search/filter works
- Login/register
- Add to cart / checkout
- Paystack callback route works (`/payment/callback`)
- Chat/messages load
- Refresh on nested route works (SPA rewrite)

---

## 3) AWS + Cloudflare (real production)

### Recommended architecture
- **S3**: static files (`dist/`)
- **CloudFront**: CDN + HTTPS
- **Cloudflare**: DNS/WAF/edge protections
- **ACM**: certificate for app domain

### Step-by-step

#### 3.1 Build
```bash
cd Frontend/Web
npm ci
npm run lint
npm test
npm run build
```

Ensure `VITE_BASE_URL` points to production API.

#### 3.2 S3 upload
1. Create S3 bucket (private preferred with CloudFront OAC).
2. Upload `dist/` contents.
3. Keep `index.html` no-cache/short TTL; hashed assets long-cache.

#### 3.3 CloudFront
1. Origin = S3 bucket (OAC).
2. Default root object: `index.html`.
3. Custom domain: `app.yourdomain.com`.
4. ACM cert (us-east-1 for CloudFront).
5. Enable compression.

#### 3.4 SPA fallback (required)
CloudFront custom error responses:
- 403 -> `/index.html` (200)
- 404 -> `/index.html` (200)

#### 3.5 Cloudflare
1. DNS `app.yourdomain.com` -> CloudFront.
2. SSL/TLS **Full (strict)**.
3. WAF/rate limiting as needed.
4. Cache static assets; do not break API domain.

### Auth/media/chat notes
- **Auth/cookies:** web calls API with credentials and CSRF handling. Use HTTPS and matching domain config on backend.
- **Media:** media URLs are served from backend/storage config; do not create a fake `/media` rewrite on the web host.
- **Chat:** needs backend ASGI/WebSocket support; REST fallback exists for some flows.
- **Payments:** frontend callback page depends on backend verify endpoint and correct `FRONTEND_URL`.

### Post-deploy checklist
- [ ] SPA deep links refresh correctly
- [ ] API requests go to correct domain
- [ ] Login/register works
- [ ] Product images load
- [ ] Cart/checkout/payment callback works
- [ ] Chat works (WebSocket) and fallback behaves reasonably
- [ ] No stale-cache issue after deploy (index.html not aggressively cached)