/**
 * Layer 4: Supabase Realtime for the teacher's live view. The browser connects with the
 * public (publishable) key plus the user's own access token, so Row Level Security decides
 * which rows reach it: a teacher only receives sessions of their own classrooms.
 */
import { apiGet } from "./http-client.js";
import { getAccessToken } from "./session.js";

const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js";
let clientPromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.supabase?.createClient) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("realtime_unavailable"));
    document.head.append(script);
    return undefined;
  });
}

async function getClient() {
  clientPromise ??= (async () => {
    const [config] = await Promise.all([apiGet("/config", { auth: false }), loadScript(SUPABASE_JS)]);
    if (!config.supabase_url || !config.supabase_publishable_key) throw new Error("realtime_unavailable");
    return window.supabase.createClient(config.supabase_url, config.supabase_publishable_key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  })();
  const client = await clientPromise;
  const token = await getAccessToken();
  if (token) client.realtime.setAuth(token);
  return client;
}

/**
 * Subscribe to changes of a table filtered by a column. Returns an unsubscribe function.
 * onChange receives { eventType, new, old }. onStatus receives "live" | "offline".
 */
export async function subscribe({ table, filter, onChange, onStatus }) {
  const client = await getClient();
  const channel = client
    .channel(`kpc-${table}-${filter}-${Math.random().toString(36).slice(2, 8)}`)
    .on("postgres_changes", { event: "*", schema: "public", table, filter }, (payload) => onChange(payload))
    .subscribe((status) => onStatus?.(status === "SUBSCRIBED" ? "live" : status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT" ? "offline" : "connecting"));
  // Keep the socket authorised when the access token is refreshed
  const timer = setInterval(async () => {
    const token = await getAccessToken();
    if (token) client.realtime.setAuth(token);
  }, 4 * 60_000);
  return () => {
    clearInterval(timer);
    client.removeChannel(channel);
  };
}
