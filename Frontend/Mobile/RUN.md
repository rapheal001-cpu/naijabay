# naijabay Mobile Run Guide

## Prerequisites

- Node.js 20+
- Expo Go on your device:
  - Official page: https://expo.dev/go
  - Android: https://play.google.com/store/apps/details?id=host.exp.exponent
  - iOS: https://apps.apple.com/us/app/expo-go/id982107779

## Install

```bash
cd Frontend/Mobile
npm install
```

## Environment

The app defaults to local development:

```bash
EXPO_PUBLIC_API_ORIGIN=http://localhost:8000
EXPO_PUBLIC_WEB_URL=http://localhost:5173
```

- Android emulator: `EXPO_PUBLIC_API_ORIGIN=http://10.0.2.2:8000`
- Physical device on same Wi-Fi: use your machine LAN IP, e.g. `http://192.168.x.x:8000`

## Start

```bash
npm start
```

Scan the QR code with Expo Go.

## Notes

- Auth uses the same cookie/session backend as web.
- API requests send `Origin` and `X-CSRFToken` for cookie-authenticated writes.
- This mobile client currently covers core flows: auth, browse, search, product detail, basic post, messages list, and profile.
