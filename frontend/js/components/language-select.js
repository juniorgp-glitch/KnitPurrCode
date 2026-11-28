/** Layer 2: language selector (es / ca / en). Native <select> for full accessibility. */
import { getLocale, LOCALES, setLocale, t } from "../i18n/index.js";
import { html } from "../utils/dom.js";
import { icon } from "./icons.js";

export function LanguageSelect({ id = "lang-select", compact = true } = {}) {
  const current = getLocale();
  return html`<label class="lang-select ${compact ? "lang-select--compact" : ""}" data-tour="language" title="${t("common.language")}">
    ${icon("globe")}
    <span class="sr-only">${t("common.language")}</span>
    <select id="${id}" data-lang-select aria-label="${t("common.language")}">
      ${LOCALES.map((l) => html`<option value="${l.code}" ${l.code === current ? "selected" : ""}>${compact ? l.short : l.label}</option>`)}
    </select>
  </label>`;
}

/** Wires every language select inside `root`. */
export function wireLanguageSelects(root = document) {
  root.querySelectorAll("[data-lang-select]").forEach((select) => {
    select.addEventListener("change", () => setLocale(select.value));
  });
}
