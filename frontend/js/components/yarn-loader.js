/**
 * Layer 2: loading indicator — a yarn ball rolling from one side to the other along its thread
 * until the work is done — and a full-screen loading screen built on it (logout, page changes).
 */
import { MASCOT } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { html, render } from "../utils/dom.js";

/** The rolling yarn ball (pure CSS animation, respects reduced motion). */
export const YarnRoller = () => html`<div class="yarn-roller" aria-hidden="true">
  <span class="yarn-roller__thread"></span>
  <span class="yarn-roller__ball">
    <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/><g fill="none" stroke-width="3" stroke-linecap="round"><path d="M8 28c13-3 30 2 47 17"/><path d="M12 17c11 7 24 19 28 39"/><path d="M30 5c5 13 5 32-6 53"/><path d="M6 40c16-5 33-3 50-16"/></g></svg>
  </span>
</div>`;

/** The same loader inside a section or panel (the only inline loading indicator of the site). */
export const InlineLoader = (message) => html`<div class="section-loading section-loading--yarn" role="status">${YarnRoller()}<span>${message ?? t("common.loadingScreen")}</span></div>`;

let screen = null;
let shownAt = 0;

function ensureScreen() {
  if (screen) return screen;
  // Pages ship the loading screen in their HTML (visible from the very first paint, before any
  // script runs): reuse it so there is never a gap between two loading screens
  screen = document.getElementById("kpc-loader");
  if (screen) {
    shownAt = performance.now();
    return screen;
  }
  screen = document.createElement("div");
  screen.className = "loading-screen";
  screen.hidden = true;
  screen.setAttribute("role", "status");
  screen.setAttribute("aria-live", "polite");
  document.body.append(screen);
  return screen;
}

/** Show the full-screen loader (MichiCode + rolling yarn) with a message. */
export function showLoadingScreen(message = "", { instant = false } = {}) {
  const el = ensureScreen();
  const card = el.querySelector(".loading-screen__card");
  if (card) {
    // Already on screen (the page's own loader, or shown before): only update the text. Rebuilding
    // it would recreate the cat image (a blank frame while it decodes) and restart the yarn ball,
    // so the loading screen would seem to blink right after the page starts
    let text = card.querySelector(".loading-screen__text");
    if (message && !text) {
      text = document.createElement("p");
      text.className = "loading-screen__text";
      card.append(text);
    }
    if (text && message) text.textContent = message;
    else text?.remove();
  } else {
    render(el, html`<div class="loading-screen__card">
      <img class="loading-screen__cat" src="${MASCOT.normal}" alt="" width="640" height="726">
      ${YarnRoller()}
      ${message ? html`<p class="loading-screen__text">${message}</p>` : ""}
    </div>`);
  }
  el.hidden = false;
  shownAt = performance.now();
  if (instant) el.classList.add("is-visible", "is-instant"); // page start: no fade-in, no blank flash
  else requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-visible")));
}

/**
 * Hide the full-screen loader only when the page is really ready: no section is still loading
 * (so a second, different loader never shows up right after this one). Gives up after 10 s.
 */
export function hideLoadingScreenWhenReady(minMs = 400) {
  const start = performance.now();
  return new Promise((resolve) => {
    const check = () => {
      const busy = document.querySelector(".section-loading:not(.loading-screen *)");
      if (busy && performance.now() - start < 10000) setTimeout(check, 120);
      else afterSettled(() => hideLoadingScreen(minMs).then(resolve));
    };
    check();
  });
}

/**
 * Runs `fn` once the page under the loader has been laid out and painted and the browser is idle.
 * Heavy pages (the block editor) keep the main thread busy for a while after they render; fading
 * out during that work drops the fade's frames and the loading screen looks cut off.
 */
function afterSettled(fn) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if ("requestIdleCallback" in window) requestIdleCallback(() => fn(), { timeout: 600 });
      else setTimeout(fn, 50);
    }),
  );
}

/** Hide it (kept on screen at least `minMs` so it never flickers). */
export function hideLoadingScreen(minMs = 500) {
  if (!screen) return Promise.resolve();
  const wait = Math.max(0, minMs - (performance.now() - shownAt));
  return new Promise((resolve) => {
    setTimeout(() => {
      screen.classList.remove("is-visible", "is-instant");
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
