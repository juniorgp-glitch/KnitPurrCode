/** Small DOM helpers shared by every layer. */

export function createElement(tag, { className, text, attrs } = {}) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Marks a string as trusted HTML so `html` does not escape it. */
export function raw(value) {
  return { __html: String(value ?? "") };
}

/**
 * Tagged template that escapes every interpolated value unless wrapped in raw().
 * Arrays are joined, so `${items.map(i => html`<li>${i}</li>`)}` works.
 */
export function html(strings, ...values) {
  return raw(
    strings.reduce((out, str, i) => {
      if (i === 0) return str;
      return out + toHtml(values[i - 1]) + str;
    }, ""),
  );
}

function toHtml(value) {
  if (value === null || value === undefined || value === false) return "";
  if (Array.isArray(value)) return value.map(toHtml).join("");
  if (typeof value === "object" && "__html" in value) return value.__html;
  return escapeHtml(value);
}

/** Renders an html`` result into a container (replacing its content). */
export function render(container, template) {
  container.innerHTML = toHtml(template);
  return container;
}

/** Builds a single element from an html`` result. */
export function fromHtml(template) {
  const tpl = document.createElement("template");
  tpl.innerHTML = toHtml(template).trim();
  return tpl.content.firstElementChild;
}

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Returns all focusable descendants (for focus traps). */
export function focusable(root) {
  return qsa(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    root,
  ).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

/** Keeps Tab focus inside `root`. Returns a cleanup function. */
export function trapFocus(root) {
  const onKey = (event) => {
    if (event.key !== "Tab") return;
    const items = focusable(root);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  root.addEventListener("keydown", onKey);
  return () => root.removeEventListener("keydown", onKey);
}
