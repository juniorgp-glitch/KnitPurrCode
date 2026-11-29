/**
 * Layer 4: session tokens (Supabase Auth via our backend), refreshed shortly before they expire.
 * Only the backend ever sees the secret key.
 *
 * Stored per TAB (sessionStorage), not per browser: each tab is its own session, like another
 * computer. Two tabs can be signed in as different people (e.g. a teacher and a student) without
 * one overwriting the other, and a new tab always starts signed out on the home page.
 */
import { API_BASE_URL, STORAGE_KEYS } from "../config/constants.js";
import { local, session as tabStore } from "../utils/storage.js";

// Sessions saved by older versions in localStorage (shared by every tab) are removed once
local.remove(STORAGE_KEYS.session);

let refreshing = null;

export function getSession() {
  return tabStore.get(STORAGE_KEYS.session);
}

export function setSession(value) {
  if (value) tabStore.set(STORAGE_KEYS.session, value);
  else tabStore.remove(STORAGE_KEYS.session);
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
