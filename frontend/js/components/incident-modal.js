/** Layer 2: "Report an incident" dialog (students and teachers). Sent to the admin panel. */
import { t } from "../i18n/index.js";
import { reportIncident } from "../services/feedback.service.js";
import { errorMessage } from "../services/auth.service.js";
import { html, qs } from "../utils/dom.js";
import { setAlert, withBusy } from "./form.js";
import { openModal } from "./modal.js";
import { toast } from "./toast.js";

const CATEGORIES = ["bug", "content", "account", "classroom", "abuse", "other"];

export function openIncidentModal() {
  openModal({
    title: t("incidents.title"),
    content: html`<form class="form incident-form" novalidate>
      <p class="muted small">${t("incidents.intro")}</p>
      <div class="field">
        <label class="label" for="incident-category">${t("incidents.category")}</label>
        <select class="input" id="incident-category" name="category" required>
          ${CATEGORIES.map((c) => html`<option value="${c}">${t(`incidents.categories.${c}`)}</option>`)}
        </select>
      </div>
      <div class="field">
        <label class="label" for="incident-description">${t("incidents.description")}</label>
        <textarea class="input" id="incident-description" name="description" rows="5" minlength="10" maxlength="2000" required placeholder="${t("incidents.placeholder")}"></textarea>
        <p class="field__hint"><span data-count>0</span>/2000</p>
      </div>
      <p class="form-alert form-alert--error" role="alert" data-alert></p>
      <div class="btn-row">
        <button type="submit" class="btn btn--primary">${t("incidents.send")}</button>
        <button type="button" class="btn btn--outline" data-close>${t("common.cancel")}</button>
      </div>
    </form>`,
    onOpen(dialog, close) {
      const form = qs("form", dialog);
      const text = qs("#incident-description", dialog);
      const counter = qs("[data-count]", dialog);
      const alertEl = qs("[data-alert]", dialog);
      text.addEventListener("input", () => {
        counter.textContent = String(text.value.length);
      });
      text.focus();
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const description = text.value.trim();
        if (description.length < 10) {
          setAlert(alertEl, t("validation.minChars", { min: 10 }));
          text.focus();
          return;
        }
        await withBusy(qs("button[type='submit']", form), t("incidents.sending"), async () => {
          try {
            await reportIncident({ category: form.elements.category.value, description, page: location.pathname + location.search });
            close();
            toast(t("incidents.sent"));
          } catch (error) {
            setAlert(alertEl, errorMessage(error));
          }
        });
      });
    },
  });
}
