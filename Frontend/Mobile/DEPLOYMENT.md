# NaijaBay Mobile Deployment

This guide covers deploying the NaijaBay mobile app (`Frontend/Mobile`, Expo + React Native).

Mobile deployment means building and releasing app binaries and pointing them to the correct backend/web URLs.

---

## 1) Before you deploy

### App stack
- Expo React Native app
- App config: `Frontend/Mobile/app.json`
- Mobile run guide: `Frontend/Mobile/RUN.md`

### Public env vars
Set for builds/runtime:
- `EXPO_PUBLIC_API_BASE_URL` (e.g. `https://api.yourdomain.com/api/v1`)
- `EXPO_PUBLIC_WEB_URL` (e.g. `https://app.yourdomain.com`)

These are public client values (no secrets).

### Backend requirements
- Production API on HTTPS
- CORS/CSRF/host settings include your real domains
- Paystack callback/web flows configured correctly

---

## 2) Local/dev test builds

```bash
cd Frontend/Mobile
npm install
npm start
```

Local API examples:
- Android emulator: `http://10.0.2.2:8000/api/v1`
- iOS simulator: `http://localhost:8000/api/v1`
- Physical device: `http://<your-lan-ip>:8000/api/v1`

For physical devices, make sure backend is reachable on LAN and mobile origins/CORS are configured for dev.

---

## 3) EAS build (recommended)

### Prerequisites
- Expo account
- EAS CLI (`npm install -g eas-cli`)
- Apple Developer account (iOS)
- Google Play Console account (Android)

### Setup
```bash
cd Frontend/Mobile
eas login
eas build:configure
```

Create/update EAS profiles (development/preview/production) and set:
- `EXPO_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api/v1`
- `EXPO_PUBLIC_WEB_URL=https://app.yourdomain.com`

### Build commands
```bash
# Preview/internal
eas build -p android --profile preview
eas build -p ios --profile preview

# Production
eas build -p android --profile production
eas build -p ios --profile production
```

---

## 4) Release to stores

### Android (Google Play)
1. Upload production AAB to Play Console.
2. Test internal track first.
3. Verify login, browse, chat, cart/checkout, payment callback flow.
4. Promote to production.

### iOS (TestFlight/App Store)
1. Upload IPA to App Store Connect.
2. Test with TestFlight.
3. Submit for review.

---

## 5) Production checklist
- [ ] API URL points to production HTTPS backend
- [ ] Web URL points to production frontend
- [ ] Auth/login works on real devices
- [ ] Media upload/display works
- [ ] Chat works (and fallback behavior acceptable)
- [ ] Cart/checkout/order flows work
- [ ] Paystack flow works end-to-end
- [ ] Deep-link/payment callback behavior tested (mobile)

> NaijaBay mobile still has some parity gaps (see project docs). Validate critical flows manually before release.