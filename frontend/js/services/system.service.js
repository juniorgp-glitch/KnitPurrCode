/** Layer 3 (services): turns raw API data into what the UI needs. */
import { apiGet } from "../api/http-client.js";

export async function getServicesStatus() {
  const health = await apiGet("/health");
  return [
    { name: "API", ok: health.status === "ok" },
    { name: "Base de datos", ok: health.services.supabase },
    { name: "IA", ok: health.services.openai },
  ];
}
