/** Layer 1 (pages): sign up for students and teachers. */
import { bindValidation, setAlert, wirePasswordToggles, withBusy } from "../components/form.js";
import { toast } from "../components/toast.js";
import { PLATFORM_EMAIL_DOMAIN, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, register } from "../services/auth.service.js";
import { CENTER_TYPES, centerTypeLabel, listCenters, listDemoCenterCodes } from "../services/center.service.js";
import { html, qs, render } from "../utils/dom.js";
import { normalize } from "../utils/text.js";
import * as v from "../utils/validation.js";

function suggestEmail(name) {
  const parts = normalize(name).replace(/[^a-z\s]/g, "").split(" ").filter(Boolean);
  return parts.length < 2 ? "" : `${parts[0]}.${parts[1]}@${PLATFORM_EMAIL_DOMAIN}`;
}

export async function initRegisterPage() {
  if (getCurrentUser()) {
    location.replace(ROUTES.classrooms);
    return;
  }

  const form = qs("#register-form");
  const alertEl = qs("#register-alert");
  const submit = qs("button[type='submit']", form);
  const centerSelect = form.elements.centerId;
  const strength = qs("#password-strength");
  wirePasswordToggles(form);

  const role = new URLSearchParams(location.search).get("role");
  if (role === "teacher" || role === "student") form.elements.role.value = role;

  const [centers, codes] = await Promise.all([listCenters(), listDemoCenterCodes()]);
  render(
    centerSelect,
    html`<option value="">${t("register.selectCenter")}</option>
      ${CENTER_TYPES.map((type) => html`<optgroup label="${centerTypeLabel(type)}">
        ${centers.filter((c) => c.type === type).map((c) => html`<option value="${c.id}">${c.name} (${c.city})</option>`)}
      </optgroup>`)}`,
  );
  render(
    qs("#centers-table tbody"),
    html`${codes.map((c) => html`<tr><td>${c.name}<span class="muted small"> · ${c.city}</span></td><td>${centerTypeLabel(c.type)}</td><td><code>${c.code}</code></td></tr>`)}`,
  );

  const validation = bindValidation(form, {
    name: v.fullName,
    email: v.platformEmail,
    password: v.password,
    confirm: (value, all) => v.required(value, t("register.confirm")) || v.matches(value, all.password),
    role: (value) => (value ? "" : t("register.roleRequired")),
    centerId: (value) => (value ? "" : t("register.centerRequired")),
    centerCode: v.centerCode,
  });

  form.elements.name.addEventListener("blur", () => {
    const suggestion = suggestEmail(form.elements.name.value);
    if (suggestion) form.elements.email.placeholder = suggestion;
  });
  form.elements.password.addEventListener("input", () => {
    strength.dataset.level = String(v.passwordScore(form.elements.password.value));
  });
  form.elements.centerCode.addEventListener("input", (event) => {
    event.target.value = event.target.value.toUpperCase();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setAlert(alertEl, "");
    if (!validation.validateAll()) return;
    const data = validation.values();

    await withBusy(submit, t("register.creating"), async () => {
      try {
        const user = await register({
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role,
          centerId: data.centerId,
          centerCode: data.centerCode,
        });
        toast(t("register.welcome", { name: user.name.split(" ")[0] }));
        location.assign(ROUTES.classrooms);
      } catch (error) {
        const fieldName = { email_taken: "email", center_code_mismatch: "centerCode" }[error.code];
        if (fieldName) {
          const field = form.elements[fieldName].closest(".field");
          field.classList.remove("is-valid");
          field.classList.add("is-invalid");
          form.elements[fieldName].setAttribute("aria-invalid", "true");
          qs(".field__error", field).textContent = errorMessage(error);
          form.elements[fieldName].focus();
        } else {
          setAlert(alertEl, errorMessage(error));
        }
      }
    });
  });
}
