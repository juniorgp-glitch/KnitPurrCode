/**
 * Layer 2: centred overlay while the code compiles and runs (MichiCode crocheting, a yarn ball
 * rolling back and forth until it finishes), then the outcome with its own drawing: success,
 * failure or infinite loop. Content cross-fades between states; click, Escape or a few seconds
 * close the result.
 */
import { MASCOT } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { html, render } from "../../utils/dom.js";
import { YarnRoller } from "../yarn-loader.js";

const MOODS = { compiling: MASCOT.compiling, success: MASCOT.success, fail: MASCOT.fail, loop: MASCOT.loop, angry: MASCOT.angry };
const MIN_COMPILING_MS = 900; // keep the loader on screen long enough to be read, never a flash

export function createCompileOverlay() {
  const el = document.createElement("div");
  el.className = "compile-overlay";
  el.hidden = true;
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.innerHTML = '<div class="compile-overlay__card"></div>';
  document.body.append(el);
  const card = el.firstElementChild;
  let timer = null;
  let shownAt = 0;
  let pending = null;

  const content = (mood, title, text) => html`
    <img class="compile-overlay__cat" src="${MOODS[mood]}" alt="" width="640" height="700">
    ${mood === "compiling" ? YarnRoller() : ""}
    <strong class="compile-overlay__title">${title}</strong>
    ${text ? html`<p class="compile-overlay__text">${text}</p>` : ""}
    ${mood === "compiling" ? "" : html`<span class="compile-overlay__hint">${t("solve.overlayClose")}</span>`}`;

  function hide() {
    clearTimeout(timer);
    clearTimeout(pending);
    el.classList.remove("is-visible");
    setTimeout(() => {
      if (!el.classList.contains("is-visible")) el.hidden = true;
    }, 380);
  }

  function paint(mood, title, text) {
    el.dataset.mood = mood;
    render(card, content(mood, title, text));
  }

  function swap(mood, title, text) {
    card.classList.add("is-switching");
    setTimeout(() => {
      paint(mood, title, text);
      card.classList.remove("is-switching");
    }, 180);
  }

  el.addEventListener("click", () => el.dataset.mood !== "compiling" && hide());
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !el.hidden && el.dataset.mood !== "compiling") hide();
  });

  return {
    compiling(title) {
      clearTimeout(timer);
      clearTimeout(pending);
      paint("compiling", title, "");
      el.hidden = false;
      shownAt = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-visible")));
    },
    result(mood, title, text) {
      const wait = el.hidden ? 0 : Math.max(0, MIN_COMPILING_MS - (performance.now() - shownAt));
      clearTimeout(pending);
      pending = setTimeout(() => {
        if (el.hidden) {
          paint(mood, title, text);
          el.hidden = false;
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-visible")));
        } else {
          swap(mood, title, text);
        }
        clearTimeout(timer);
        timer = setTimeout(hide, mood === "angry" ? 6000 : 3400);
      }, wait);
    },
    hide,
  };
}

let shared = null;
/** MichiCode angry in the middle of the screen (student asked for the solution). */
export function showAngry(title, text) {
  shared ??= createCompileOverlay();
  shared.result("angry", title, text);
}