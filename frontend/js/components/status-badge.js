/** Layer 2 (components): reusable, presentation-only UI. */
import { t } from "../i18n/index.js";
import { createElement } from "../utils/dom.js";

export function StatusBadge({ name, ok }) {
  return createElement("span", {
    className: `badge${ok ? " badge--ok" : ""}`,
    text: `${name}: ${ok ? t("footer.ok") : t("footer.notConfigured")}`,
  });
}
