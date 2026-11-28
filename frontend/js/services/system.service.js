/** Layer 3 (services): turns raw API data into what the UI needs. */
import { apiGet } from "../api/http-client.js";
import { t } from "../i18n/index.js";

export async function getServicesStatus() {
  const health = await apiGet("/health");
  return [
    { name: "API", ok: health.status === "ok" },
    { name: t("footer.database"), ok: health.services.supabase },
    { name: t("footer.ai"), ok: health.services.openai },
  ];
}
