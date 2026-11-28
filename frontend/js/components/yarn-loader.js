/**
 * Layer 2: loading indicator — a yarn ball rolling from one side to the other along its thread
 * until the work is done — and a full-screen loading screen built on it (logout, page changes).
 */
import { MASCOT } from "../config/constants.js";
import { html, render } from "../utils/dom.js";

/** The rolling yarn ball (pure CSS animation, respects reduced motion). */
export const YarnRoller = () => html`<div class="yarn-roller" aria-hidden="true">
  <span class="yarn-roller__thread"></span>
  <span class="yarn-roller__ball">
    <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/><g fill="none" stroke-width="3" stroke-linecap="round"><path d="M8 28c13-3 30 2 47 17"/><path d="M12 17c11 7 24 19 28 39"/><path d="M30 5c5 13 5 32-6 53"/><path d="M6 40c16-5 33-3 50-16"/></g></svg>
  </span>
</div>`;

let screen = null;
let shownAt = 0;

function ensureScreen() {
  if (screen) return screen;
  screen = document.createElement("div");
  screen.className = "loading-screen";
  screen.hidden = true;
  screen.setAttribute("role", "status");
  screen.setAttribute("aria-live", "polite");
  document.body.append(screen);
  return screen;
}

/** Show the full-screen loader (MichiCode + rolling yarn) with a message. */
export function showLoadingScreen(message = "") {
  const el = ensureScreen();
  render(el, html`<div class="loading-screen__card">
    <img class="loading-screen__cat" src="${MASCOT.normal}" alt="" width="640" height="726">
    ${YarnRoller()}
    ${message ? html`<p class="loading-screen__text">${message}</p>` : ""}
  </div>`);
  el.hidden = false;
  shownAt = performance.now();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-visible")));
}

/** Hide it (kept on screen at least `minMs` so it never flickers). */
export function hideLoadingScreen(minMs = 500) {
  if (!screen) return Promise.resolve();
  const wait = Math.max(0, minMs - (performance.now() - shownAt));
  return new Promise((resolve) => {
    setTimeout(() => {
      screen.classList.remove("is-visible");
      setTimeout(() => {
        if (!screen.classList.contains("is-visible")) screen.hidden = true;
        resolve();
      }, 320);
    }, wait);
  });
}

/** Show the loader, wait a moment so it is seen, then navigate. */
export function navigateWithLoader(url, message, delay = 900) {
  showLoadingScreen(message);
  setTimeout(() => location.assign(url), delay);
}
