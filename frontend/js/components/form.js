/**
 * Layer 2: wires client-side validation to a form.
 * Errors appear after a field is touched (blur) or on submit, and clear as the user fixes them.
 */
import { qs, qsa, render } from "../utils/dom.js";
import { icon } from "./icons.js";

/** Show/hide password buttons: <button data-toggle-password aria-controls="input-id">. */
export function wirePasswordToggles(root = document) {
  qsa("[data-toggle-password]", root).forEach((button) => {
    const input = document.getElementById(button.getAttribute("aria-controls"));
    button.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.setAttribute("aria-pressed", String(show));
      button.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
      render(button, icon(show ? "eyeOff" : "eye"));
    });
  });
}

/**
 * @param {HTMLFormElement} form
 * @param {Record<string, (value: string, values: Record<string,string>) => string>} rules
 */
export function bindValidation(form, rules) {
  const touched = new Set();

  const values = () => Object.fromEntries(new FormData(form).entries());

  function validateField(name) {
    const input = form.elements[name];
    if (!input || !rules[name]) return true;
    const field = (input.length && !input.tagName ? input[0] : input).closest(".field, fieldset");
    const message = rules[name](String(values()[name] ?? ""), values());
    const errorEl = field ? qs(".field__error", field) : null;

    field?.classList.toggle("is-invalid", Boolean(message));
    field?.classList.toggle("is-valid", !message && String(values()[name] ?? "").length > 0);
    if (errorEl) errorEl.textContent = message;
    const controls = input.length && !input.tagName ? [...input] : [input];
    controls.forEach((c) => c.setAttribute("aria-invalid", message ? "true" : "false"));
    return !message;
  }

  form.addEventListener("focusout", (event) => {
    const name = event.target.name;
    if (!name || !rules[name]) return;
    // An empty, untouched field does not complain on blur: "required" errors appear on submit.
    // Otherwise the error message shifts the layout and can swallow a click on the submit button.
    if (!touched.has(name) && !String(event.target.value ?? "").trim()) return;
    touched.add(name);
    validateField(name);
  });

  form.addEventListener("input", (event) => {
    const name = event.target.name;
    if (touched.has(name)) validateField(name);
    // Dependent fields (e.g. confirm password) re-check when their source changes
    Object.keys(rules).forEach((other) => {
      if (other !== name && touched.has(other)) validateField(other);
    });
  });

  form.addEventListener("change", (event) => {
    const name = event.target.name;
    if (name && rules[name]) {
      touched.add(name);
      validateField(name);
    }
  });

  return {
    /** Validates everything; focuses the first invalid field. */
    validateAll() {
      const names = Object.keys(rules);
      names.forEach((n) => touched.add(n));
      const results = names.map((n) => [n, validateField(n)]);
      const firstInvalid = results.find(([, ok]) => !ok)?.[0];
      if (firstInvalid) {
        const el = form.elements[firstInvalid];
        (el.length && !el.tagName ? el[0] : el).focus();
      }
      return !firstInvalid;
    },
    values,
  };
}

/** Disables a submit button and shows a busy label while `task` runs. */
export async function withBusy(button, busyLabel, task) {
  const original = button.innerHTML;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.textContent = busyLabel;
  try {
    return await task();
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.innerHTML = original;
  }
}

/** Shows or hides a form-level alert element. */
export function setAlert(el, message) {
  el.textContent = message ?? "";
  el.classList.toggle("is-visible", Boolean(message));
}
