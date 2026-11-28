/** Layer 3: session management on top of the auth API. */
import * as authApi from "../api/auth.api.js";
import { ROUTES, STORAGE_KEYS } from "../config/constants.js";
import { local } from "../utils/storage.js";

const listeners = new Set();
let currentUser = local.get(STORAGE_KEYS.session)?.user ?? null;

function setSession(user) {
  currentUser = user;
  if (user) local.set(STORAGE_KEYS.session, { user, startedAt: new Date().toISOString() });
  else local.remove(STORAGE_KEYS.session);
  listeners.forEach((fn) => fn(user));
}

export function getCurrentUser() {
  return currentUser;
}

export function isAuthenticated() {
  return Boolean(currentUser);
}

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

/** Re-reads the user from the API (e.g. the demo DB was reset). Logs out if it vanished. */
export async function refreshSession() {
  if (!currentUser) return null;
  const user = await authApi.getUser(currentUser.id);
  setSession(user);
  return user;
}

/** Guard for private pages: redirects to login and returns false when signed out. */
export function requireAuth() {
  if (currentUser) return true;
  const next = encodeURIComponent(location.pathname + location.search);
  location.replace(`${ROUTES.login}?next=${next}`);
  return false;
}

/** Only allow same-site relative redirects after login (no open redirects). */
export function safeNextUrl(fallback = ROUTES.classrooms) {
  const next = new URLSearchParams(location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export const ROLE_LABELS = { student: "Alumno/a", teacher: "Profesor/a", admin: "Administración" };
