/**
 * Layer 4: session tokens (Supabase Auth via our backend). Stored in localStorage and refreshed
 * shortly before they expire. Only the backend ever sees the secret key.
 */
import { API_BASE_URL, STORAGE_KEYS } from "../config/constants.js";
import { local } from "../utils/storage.js";

let refreshing = null;

export function getSession() {
  return local.get(STORAGE_KEYS.session);
}

export function setSession(value) {
  if (value) local.set(STORAGE_KEYS.session, value);
  else local.remove(STORAGE_KEYS.session);
}

export function updateStoredUser(user) {
  const current = getSession();
  if (current) setSession({ ...current, user });
}

async function refresh(refreshToken) {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) {
    setSession(null);
    return null;
  }
  const data = await response.json();
  setSession({ user: data.user, ...data.session });
  return data.session.accessToken;
}

/** A valid access token (refreshing it when it is about to expire), or null when signed out. */
export async function getAccessToken({ force = false } = {}) {
  const session = getSession();
  if (!session?.accessToken) return null;
  const expiresSoon = !session.expiresAt || session.expiresAt * 1000 - Date.now() < 60_000;
  if (!force && !expiresSoon) return session.accessToken;
  refreshing ??= refresh(session.refreshToken).finally(() => {
    refreshing = null;
  });
  return refreshing;
}
