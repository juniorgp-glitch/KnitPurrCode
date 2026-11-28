/**
 * Layer 4 (data access): authentication against the backend (Supabase Auth behind it).
 * Errors carry a `code` the UI translates (errors.<code> in the locale files).
 */
import { apiGet, apiPatch, apiPost } from "./http-client.js";
import { setSession, updateStoredUser } from "./session.js";

function store(data) {
  setSession({ user: data.user, ...data.session });
  return data.user;
}

export async function login(email, password) {
  return store(await apiPost("/auth/login", { email: email.trim().toLowerCase(), password }, { auth: false }));
}

export async function register({ name, email, password, role, centerId, centerCode }) {
  return store(
    await apiPost(
      "/auth/register",
      { name: name.trim(), email: email.trim().toLowerCase(), password, role, centerId, centerCode: centerCode.trim().toUpperCase() },
      { auth: false },
    ),
  );
}

export async function fetchMe() {
  const user = await apiGet("/me");
  updateStoredUser(user);
  return user;
}

export async function updateMe(patch) {
  const user = await apiPatch("/me", patch);
  updateStoredUser(user);
  return user;
}

export function logout() {
  setSession(null);
}

export const badges = (slugs) => apiGet(`/users/badges?slugs=${encodeURIComponent(slugs.join(","))}`);
