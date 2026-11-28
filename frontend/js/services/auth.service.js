/** Layer 3: session management on top of the auth API. */
import * as authApi from "../api/auth.api.js";
import { ROUTES, STORAGE_KEYS } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { local } from "../utils/storage.js";

const listeners = new Set();
let currentUser = local.get(STORAGE_KEYS.session)?.user ?? null;

function setSession(user) {
  currentUser = user;
  if (user) local.set(STORAGE_KEYS.session, { user, startedAt: new Date().toISOString() });
  else local.remove(STORAGE_KEYS.session);
  listeners.forEach((fn) => fn(user));
}

export const getCurrentUser = () => currentUser;
export const isAuthenticated = () => Boolean(currentUser);

export function onAuthChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function login(email, password) {
  const user = await authApi.login(email, password);
  setSession(user);
  return user;
}

export async function register(payload) {
  const user = await authApi.register(payload);
  setSession(user);
  return user;
}

export function logout() {
  setSession(null);
}

export async function updateProfile(patch) {
  const user = await authApi.updateUser(currentUser.id, patch);
  setSession(user);
  return user;
}

/** Guard for private pages: redirects to login and returns false when signed out. */
export function requireAuth() {
  if (currentUser) return true;
  const next = encodeURIComponent(location.pathname + location.search + location.hash);
  location.replace(`${ROUTES.login}?next=${next}`);
  return false;
}

/** Only allow same-site relative redirects after login (no open redirects). */
export function safeNextUrl(fallback = ROUTES.classrooms) {
  const next = new URLSearchParams(location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export const roleLabel = (role) => t(`roles.${role}`);

/** Translates an API error code (errors.<code>) with a generic fallback. */
export function errorMessage(error) {
  const key = `errors.${error?.code ?? "generic"}`;
  const text = t(key);
  return text === key ? t("errors.generic") : text;
}
