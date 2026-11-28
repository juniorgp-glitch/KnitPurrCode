/** Layer 3: session management on top of the auth API (Supabase Auth via the backend). */
import * as authApi from "../api/auth.api.js";
import { getSession, setSession } from "../api/session.js";
import { ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";

const listeners = new Set();

/** Only a session with tokens counts. Older demo sessions (no token) are discarded, otherwise the
 *  login page (user present) and the private pages (token missing) would redirect to each other forever. */
function storedUser() {
  const stored = getSession();
  if (stored?.user && stored.accessToken) return stored.user;
  if (stored) setSession(null);
  return null;
}

let currentUser = storedUser();

function setUser(user) {
  currentUser = user;
  listeners.forEach((fn) => fn(user));
}

export const getCurrentUser = () => currentUser;
export const isAuthenticated = () => Boolean(currentUser);
export const isAdmin = () => currentUser?.role === "admin";

export function onAuthChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function login(email, password) {
  const user = await authApi.login(email, password);
  setUser(user);
  return user;
}

export async function register(payload) {
  const user = await authApi.register(payload);
  setUser(user);
  return user;
}

export function logout() {
  authApi.logout();
  setUser(null);
}

/** Refresh the signed-in user from the server (achievements, badge, prefs). */
export async function refreshUser() {
  if (!currentUser) return null;
  try {
    const user = await authApi.fetchMe();
    setUser(user);
    return user;
  } catch (error) {
    if (error.status === 401) setUser(null);
    return currentUser;
  }
}

export async function updateProfile(patch) {
  const user = await authApi.updateMe(patch);
  setUser(user);
  return user;
}

/** Guard for private pages: redirects to login and returns false when signed out. */
export function requireAuth() {
  if (currentUser && getSession()?.accessToken) return true;
  const next = encodeURIComponent(location.pathname + location.search + location.hash);
  location.replace(`${ROUTES.login}?next=${next}`);
  return false;
}

/** Only allow same-site relative redirects after login (no open redirects). */
export function safeNextUrl(fallback = ROUTES.classrooms) {
  const next = new URLSearchParams(location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export const homeFor = (user) => (user?.role === "admin" ? ROUTES.admin : ROUTES.classrooms);

export const roleLabel = (role) => t(`roles.${role}`);

/** Translates an API error code (errors.<code>) with a generic fallback. */
export function errorMessage(error) {
  const key = `errors.${error?.code ?? "generic"}`;
  const text = t(key, error?.params ?? {});
  return text === key ? t("errors.generic") : text;
}
