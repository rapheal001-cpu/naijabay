// Public configuration only. Never put secrets here - these values are bundled
// into the app. Override with EXPO_PUBLIC_* variables at build time.
// Local development by default. Do not hardcode a live production URL here.
// Android emulator: http://10.0.2.2:8000
// Physical device on the same Wi-Fi: http://<LAN-IP>:8000
const DEFAULT_API_ORIGIN = 'http://localhost:8000';
const DEFAULT_WEB_URL = 'http://localhost:5173';

const rawOrigin = (process.env.EXPO_PUBLIC_API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/+$/, '');

export const config = {
  apiOrigin: rawOrigin,
  apiBaseUrl: `${rawOrigin}/api/v1`,
  webUrl: process.env.EXPO_PUBLIC_WEB_URL || DEFAULT_WEB_URL,
};
