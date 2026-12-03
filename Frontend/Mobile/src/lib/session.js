import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'naijabay.session.cookies';

let cookieHeader = '';
let loadPromise = null;

function parseCookieString(value) {
  const jar = {};
  String(value || '')
    .split(';')
    .forEach((part) => {
      const index = part.indexOf('=');
      if (index > 0) {
        const name = part.slice(0, index).trim();
        jar[name] = part.slice(index + 1).trim();
      }
    });
  return jar;
}

function parseSetCookie(value) {
  const jar = {};
  const headers = Array.isArray(value) ? value : [value];
  headers.filter(Boolean).forEach((header) => {
    String(header)
      .split(/,(?=\s*[^;,=\s]+=)/)
      .forEach((part) => {
        const pair = part.split(';')[0].trim();
        const index = pair.indexOf('=');
        if (index > 0) {
          const name = pair.slice(0, index).trim();
          const content = pair.slice(index + 1).trim();
          if (content) jar[name] = content;
          else delete jar[name];
        }
      });
  });
  return jar;
}

export function ensureSessionLoaded() {
  if (!loadPromise) {
    loadPromise = SecureStore.getItemAsync(STORAGE_KEY)
      .then((stored) => {
        cookieHeader = stored || '';
      })
      .catch(() => {
        cookieHeader = '';
      });
  }
  return loadPromise;
}

export function getCookieHeader() {
  return cookieHeader;
}

export function getCsrfToken() {
  const jar = parseCookieString(cookieHeader);
  return jar.csrftoken || '';
}

export async function saveCookies(setCookieHeader) {
  if (!setCookieHeader) return;
  await ensureSessionLoaded();
  const jar = parseCookieString(cookieHeader);
  Object.assign(jar, parseSetCookie(setCookieHeader));
  cookieHeader = Object.entries(jar)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
  try {
    if (cookieHeader) await SecureStore.setItemAsync(STORAGE_KEY, cookieHeader);
    else await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    // Private mode / storage disabled - keep the in-memory session usable.
  }
}

export async function clearSession() {
  cookieHeader = '';
  try {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    // Ignore storage errors during sign-out.
  }
}
