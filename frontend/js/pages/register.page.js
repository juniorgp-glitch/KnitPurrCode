/** Layer 1 (pages): sign up for students and teachers. */
import { bindValidation, setAlert, wirePasswordToggles, withBusy } from "../components/form.js";
import { toast } from "../components/toast.js";
import { PLATFORM_EMAIL_DOMAIN, ROUTES } from "../config/constants.js";
import { getCurrentUser, register } from "../services/auth.service.js";
import { CENTER_TYPE_LABEL as TYPE_LABEL, listCenters, listDemoCenterCodes } from "../services/center.service.js";
import { html, qs, render } from "../utils/dom.js";
import { normalize } from "../utils/text.js";
import * as v from "../utils/validation.js";

function suggestEmail(name) {
  const parts = normalize(name).replace(/[^a-z\s]/g, "").split(" ").filter(Boolean);
  if (parts.length < 2) return "";
  return `${parts[0]}.${parts[1]}@${PLATFORM_EMAIL_DOMAIN}`;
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

  // Pre-select role from ?role=teacher|student (links on the landing page)
  const role = new URLSearchParams(location.search).get("role");
  if (role === "teacher" || role === "student") form.elements.role.value = role;

  const [centers, codes] = await Promise.all([listCenters(), listDemoCenterCodes()]);
  render(
    centerSelect,
    html`<option value="">Selecciona tu centro…</option>
      ${["school", "academy"].map(
        (type) => html`<optgroup label="${TYPE_LABEL[type]}">
          ${centers.filter((c) => c.type === type).map((c) => html`<option value="${c.id}">${c.name} (${c.city})</option>`)}
        </optgroup>`,
      )}`,
  );
  render(
    qs("#centers-table tbody"),
    html`${codes.map((c) => html`<tr><td>${c.name}</td><td><code>${c.code}</code></td></tr>`)}`,
  );

  const validation = bindValidation(form, {
    name: v.fullName,
    email: v.platformEmail,
    password: v.password,
    confirm: (value, all) => v.required(value, "Repetir la contraseña") || v.matches(value, all.password),
    role: (value) => (value ? "" : "Elige si eres alumno/a o profesor/a."),
    centerId: (value) => (value ? "" : "Selecciona tu centro educativo."),
    centerCode: v.centerCode,
  });

  // Help with the platform email format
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

    await withBusy(submit, "Creando tu cuenta…", async () => {
      try {
        const user = await register({
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role,
          centerId: data.centerId,
          centerCode: data.centerCode,
        });
        toast(`¡Bienvenido/a, ${user.name.split(" ")[0]}! Tu cuenta está lista.`);
        location.assign(ROUTES.classrooms);
      } catch (error) {
        const fieldByCode = { email_taken: "email", center_code_mismatch: "centerCode" };
        const fieldName = fieldByCode[error.code];
        if (fieldName) {
          const field = form.elements[fieldName].closest(".field");
          field.classList.remove("is-valid");
          field.classList.add("is-invalid");
          form.elements[fieldName].setAttribute("aria-invalid", "true");
          qs(".field__error", field).textContent = error.message;
          form.elements[fieldName].focus();
        } else {
          setAlert(alertEl, error.message ?? "No se ha podido crear la cuenta.");
        }
      }
    });
  });
}
