/** Layer 2: transient notifications. */
import { fromHtml, html } from "../utils/dom.js";
import { icon } from "./icons.js";

let region;

function getRegion() {
  if (!region) {
    region = fromHtml(html`<div class="toast-region" role="status" aria-live="polite"></div>`);
    document.body.append(region);
  }
  return region;
}

export function toast(message, { type = "success", duration = 3500 } = {}) {
  const iconName = type === "error" ? "alert" : type === "info" ? "info" : "checkCircle";
  const el = fromHtml(html`<div class="toast toast--${type}">${icon(iconName)}<span>${message}</span></div>`);
  getRegion().append(el);
  setTimeout(() => {
    el.classList.add("is-leaving");
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }, duration);
}
