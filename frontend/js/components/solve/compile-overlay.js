/**
 * Layer 2: centred overlay shown while the code compiles and runs (MichiCode crocheting, with a
 * spinning yarn ball as the loading indicator) and then the outcome: success, failure or an
 * infinite loop, each with its own MichiCode drawing. Click, Escape or a few seconds close it.
 */
import { MASCOT } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { html, qs, render } from "../../utils/dom.js";

const MOODS = {
  compiling: MASCOT.compiling,
  success: MASCOT.success,
  fail: MASCOT.fail,
  loop: MASCOT.loop,
};

/** Spinning yarn ball with a trailing thread (loading indicator). */
export const YarnSpinner = () => html`<svg class="yarn-spinner" viewBox="0 0 64 64" aria-hidden="true">
  <path class="yarn-spinner__thread" d="M33 58 C 20 62, 8 58, 4 50" fill="none" stroke-width="3" stroke-linecap="round"/>
  <g class="yarn-spinner__ball">
    <circle cx="32" cy="30" r="22"/>
    <g fill="none" stroke-width="2.4" stroke-linecap="round">
      <path d="M12 26c11-2 25 2 39 14"/><path d="M15 17c9 6 20 16 23 34"/><path d="M30 8.5c4 11 4 27-5 44"/><path d="M11 36c13-4 27-2 41-13"/>
    </g>
  </g>
</svg>`;

export function createCompileOverlay() {
  const el = document.createElement("div");
  el.className = "compile-overlay";
  el.hidden = true;
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  document.body.append(el);
  let timer = null;

  const hide = () => {
    clearTimeout(timer);
    el.classList.remove("is-visible");
    setTimeout(() => {
      if (!el.classList.contains("is-visible")) el.hidden = true;
    }, 220);
  };

  el.addEventListener("click", () => {
    if (el.dataset.mood !== "compiling") hide();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !el.hidden && el.dataset.mood !== "compiling") hide();
  });

  function show(mood, title, text = "") {
    clearTimeout(timer);
    el.dataset.mood = mood;
    render(
      el,
      html`<div class="compile-overlay__card">
        <img class="compile-overlay__cat" src="${MOODS[mood]}" alt="" width="640" height="700">
        ${mood === "compiling" ? YarnSpinner() : ""}
        <strong class="compile-overlay__title">${title}</strong>
        ${text ? html`<p class="compile-overlay__text">${text}</p>` : ""}
        ${mood === "compiling" ? "" : html`<span class="compile-overlay__hint">${t("solve.overlayClose")}</span>`}
      </div>`,
    );
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add("is-visible"));
    if (mood !== "compiling") timer = setTimeout(hide, 3200);
    qs(".compile-overlay__cat", el).decoding = "async";
  }

  return {
    compiling: (title) => show("compiling", title),
    result: (mood, title, text) => show(mood, title, text),
    hide,
  };
}
