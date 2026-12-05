// Loads Google Identity Services and resolves the popup OAuth authorization code.
const GSI_SRC = "https://accounts.google.com/gsi/client";

let gsiPromise = null;

function loadGsi() {
  if (typeof window === "undefined") return Promise.reject(new Error("Google sign-in is not available."));
  if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
  if (gsiPromise) return gsiPromise;
  gsiPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GSI_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Google sign-in. Check your connection and try again."));
    document.head.appendChild(s);
  });
  return gsiPromise;
}

export async function requestGoogleAuthorizationCode(clientId) {
  const id = (clientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
  if (!id) throw new Error("Google sign-in is not configured. Please use email and password.");
  await loadGsi();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Google sign-in timed out. Please try again.")), 180000);
    const client = window.google.accounts.oauth2.initCodeClient({
      client_id: id,
      scope: "openid profile email",
      ux_mode: "popup",
      redirect_uri: "postmessage",
      callback: (res) => {
        window.clearTimeout(timeout);
        if (res && res.code) resolve(res.code);
        else reject(new Error(res && res.error ? `Google sign-in failed: ${res.error}` : "Google sign-in failed."));
      },
      error_callback: (err) => {
        window.clearTimeout(timeout);
        if (
          err?.type === "popup_closed_by_user" ||
          /popup.*closed/i.test(err?.message || "")
        ) {
          reject(Object.assign(new Error("Google sign-in cancelled."), { silent: true }));
          return;
        }
        reject(new Error((err && err.message) || "Google sign-in failed. Please try again."));
      },
    });
    client.requestCode();
  });
}
