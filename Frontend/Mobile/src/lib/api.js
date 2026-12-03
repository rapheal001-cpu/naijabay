import axios from 'axios';

import { config } from '../config';
import { normalizeError } from './errors';
import { clearSession, ensureSessionLoaded, getCookieHeader, getCsrfToken, saveCookies } from './session';

export const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 20000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Origin: config.apiOrigin,
  },
});

const AUTH_PATHS = ['/accounts/auth/login/', '/accounts/auth/registration/', '/accounts/auth/token/refresh/'];
const UNSAFE_METHODS = new Set(['post', 'put', 'patch', 'delete']);

function isAuthPath(url = '') {
  return AUTH_PATHS.some((path) => url.includes(path));
}

async function captureCookies(response) {
  const setCookie = response?.headers?.['set-cookie'];
  if (setCookie) await saveCookies(setCookie);
}

api.interceptors.request.use(async (request) => {
  await ensureSessionLoaded();
  const cookie = getCookieHeader();
  if (cookie) request.headers.Cookie = cookie;
  const method = String(request.method || 'get').toLowerCase();
  if (UNSAFE_METHODS.has(method)) {
    const csrf = getCsrfToken();
    if (csrf) request.headers['X-CSRFToken'] = csrf;
  }
  return request;
});

async function refreshSession() {
  const cookie = getCookieHeader();
  const csrf = getCsrfToken();
  const response = await axios.post(
    `${config.apiBaseUrl}/accounts/auth/token/refresh/`,
    {},
    {
      headers: {
        Accept: 'application/json',
        Origin: config.apiOrigin,
        ...(cookie ? { Cookie: cookie } : {}),
        ...(csrf ? { 'X-CSRFToken': csrf } : {}),
      },
      timeout: 15000,
    },
  );
  await captureCookies(response);
  return response;
}

api.interceptors.response.use(
  async (response) => {
    await captureCookies(response);
    return response;
  },
  async (error) => {
    const response = error.response;
    if (response) await captureCookies(response);

    if (response?.status === 401 && !error.config?._retried && !isAuthPath(error.config?.url)) {
      error.config._retried = true;
      try {
        await refreshSession();
        return api(error.config);
      } catch {
        await clearSession();
      }
    }

    return Promise.reject(normalizeError(error));
  },
);

export function unwrapList(data) {
  if (Array.isArray(data)) return data;
  return data?.results ?? [];
}
