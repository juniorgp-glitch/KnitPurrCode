/**
 * Layer 4 (data access): fetch wrapper for the backend API.
 * Adds the access token, retries once after refreshing an expired session, and turns error
 * responses into ApiError { status, code, params } (codes are translated by the UI).
 */
import { API_BASE_URL } from "../config/constants.js";
import { getAccessToken, getSession, setSession } from "./session.js";

export class ApiError extends Error {
  constructor(status, code = "generic", params = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.params = params;
  }
}

async function send(path, { method, body, auth, token }) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${API_BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  let token = auth ? await getAccessToken() : null;
  let response;
  try {
    response = await send(path, { method, body, auth, token });
    if (response.status === 401 && auth && token) {
      token = await getAccessToken({ force: true });
      if (token) response = await send(path, { method, body, auth, token });
    }
  } catch {
    throw new ApiError(0, "network");
  }
  if (response.status === 204) return null;
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const code = data?.error?.code ?? (response.status === 429 ? "rate_limited" : "generic");
    if (response.status === 401 && auth) setSession(null);
    throw new ApiError(response.status, code, data?.error?.params ?? {});
  }
  // Any response can report newly unlocked achievements: the UI celebrates them
  if (Array.isArray(data?.unlocked) && data.unlocked.length) {
    window.dispatchEvent(new CustomEvent("kpc:unlocked", { detail: data.unlocked }));
  }
  return data;
}

/** Fire-and-forget POST that survives the page being closed (keepalive), e.g. "the student left". */
export function apiBeacon(path, body) {
  const token = getSession()?.accessToken;
  if (!token) return;
  try {
    fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body ?? {}),
    }).catch(() => {});
  } catch {
    // the page is closing: nothing else to do
  }
}

export const apiGet = (path, opts) => api(path, { ...opts, method: "GET" });
export const apiPost = (path, body, opts) => api(path, { ...opts, method: "POST", body: body ?? {} });
export const apiPatch = (path, body, opts) => api(path, { ...opts, method: "PATCH", body });
export const apiPut = (path, body, opts) => api(path, { ...opts, method: "PUT", body });
export const apiDelete = (path, opts) => api(path, { ...opts, method: "DELETE" });
