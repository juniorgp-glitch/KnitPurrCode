/** Layer 2: guided tour with spotlight. Next / back / skip / close, keyboard and resize aware. */
import { MASCOT, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { getSteps, hasTutorial, markSeen } from "../services/tutorial.service.js";
import { fromHtml, html, qs, render, trapFocus } from "../utils/dom.js";
import { icon } from "./icons.js";

const FACE = { normal: MASCOT.face.normal, thinking: MASCOT.face.thinking, sad: MASCOT.face.sad, angry: MASCOT.face.angry };
const PAD = 8;
const GAP = 14;

let active = null;

function isVisible(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
}

export function startTutorial(page = document.body.dataset.page) {
  if (!hasTutorial(page)) {
    // Pages without their own tour send the user to the main one.
    location.assign(`${ROUTES.home}?tutorial=1`);
    return;
  }
  active?.close();

  const steps = getSteps(page);
  let index = 0;
  const previouslyFocused = document.activeElement;

  const root = fromHtml(html`
    <div class="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div class="tour__backdrop"></div>
      <div class="tour__spotlight" hidden></div>
      <div class="tour__card" tabindex="-1"></div>
    </div>`);
  document.body.append(root);

  const spotlight = qs(".tour__spotlight", root);
  const card = qs(".tour__card", root);
  const releaseTrap = trapFocus(card);
  let target = null;
  let frame = 0;

  function renderCard() {
    const step = steps[index];
    const last = index === steps.length - 1;
    render(
      card,
      html`
      <button type="button" class="btn btn--ghost btn--icon btn--sm tour__close" data-tour-close aria-label="${t("tour.ui.close")}">${icon("close")}</button>
      <div class="tour__head">
        <img src="${FACE[step.mood] ?? FACE.normal}" alt="" width="44" height="44">
        <div>
          <div class="tour__step" data-step="${index + 1}" data-total="${steps.length}">${t("tour.ui.step", { current: index + 1, total: steps.length })}</div>
          <h3 id="tour-title">${step.title}</h3>
        </div>
      </div>
      <p>${step.text}</p>
      <div class="tour__dots" aria-hidden="true">${steps.map((_, i) => html`<span class="${i === index ? "is-active" : ""}"></span>`)}</div>
      <div class="tour__nav">
        ${last ? html`<span class="tour__skip"></span>` : html`<button type="button" class="btn btn--ghost btn--sm tour__skip" data-tour-skip>${t("tour.ui.skip")}</button>`}
        <button type="button" class="btn btn--outline btn--sm" data-tour-prev ${index === 0 ? "disabled" : ""}>${icon("chevronLeft")} ${t("tour.ui.back")}</button>
        <button type="button" class="btn btn--primary btn--sm" data-tour-next data-last="${String(last)}">${last ? html`${t("tour.ui.finish")} ${icon("check")}` : html`${t("tour.ui.next")} ${icon("chevronRight")}`}</button>
      </div>`,
    );
    qs("[data-tour-next]", card).focus();
  }

  /** Places spotlight and card. With { moveCard: false } only the spotlight follows the target. */
  function position(options) {
    const moveCard = options?.moveCard !== false;
    const step = steps[index];
    if (!target || !isVisible(target)) {
      root.classList.remove("has-target");
      spotlight.hidden = true;
      card.classList.add("is-centered");
      return;
    }

    const rect = target.getBoundingClientRect();
    root.classList.add("has-target");
    spotlight.hidden = false;
    Object.assign(spotlight.style, {
      top: `${rect.top - PAD}px`,
      left: `${rect.left - PAD}px`,
      width: `${rect.width + PAD * 2}px`,
      height: `${rect.height + PAD * 2}px`,
    });
    // Keep the card still while a moving target (the yarn ball) is followed: buttons stay clickable
    if (!moveCard && !card.classList.contains("is-centered")) return;

    card.classList.remove("is-centered");
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;

    const fits = {
      bottom: rect.bottom + PAD + GAP + ch < vh,
      top: rect.top - PAD - GAP - ch > 0,
      left: rect.left - PAD - GAP - cw > 0,
      right: rect.right + PAD + GAP + cw < vw,
    };
    const order = [step.placement ?? "bottom", "bottom", "top", "right", "left"];
    const placement = order.find((p) => fits[p]);

    let top;
    let left;
    if (placement === "bottom") {
      top = rect.bottom + PAD + GAP;
      left = rect.left + rect.width / 2 - cw / 2;
    } else if (placement === "top") {
      top = rect.top - PAD - GAP - ch;
      left = rect.left + rect.width / 2 - cw / 2;
    } else if (placement === "right") {
      top = rect.top + rect.height / 2 - ch / 2;
      left = rect.right + PAD + GAP;
    } else if (placement === "left") {
      top = rect.top + rect.height / 2 - ch / 2;
      left = rect.left - PAD - GAP - cw;
    } else {
      // Target bigger than the viewport: pin the card to the bottom of the screen
      top = vh - ch - 16;
      left = vw / 2 - cw / 2;
    }

    card.style.top = `${Math.max(12, Math.min(top, vh - ch - 12))}px`;
    card.style.left = `${Math.max(12, Math.min(left, vw - cw - 12))}px`;
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(position);
  }

  function go(to) {
    index = Math.max(0, Math.min(steps.length - 1, to));
    const selector = steps[index].target;
    target = selector ? document.querySelector(selector) : null;
    renderCard();
    if (target && isVisible(target)) {
      const rect = target.getBoundingClientRect();
      const offscreen = rect.top < 80 || rect.bottom > window.innerHeight - 40;
      if (offscreen) target.scrollIntoView({ block: rect.height > window.innerHeight * 0.6 ? "start" : "center", behavior: "smooth" });
    }
    schedule();
    setTimeout(schedule, 450); // after smooth scrolling settles
  }

  function close() {
    clearInterval(ticker);
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule, true);
    document.removeEventListener("keydown", onKey);
    releaseTrap();
    root.remove();
    markSeen();
    active = null;
    previouslyFocused?.focus?.();
  }

  function onKey(event) {
    if (event.key === "Escape") close();
    else if (event.key === "ArrowRight") index === steps.length - 1 ? close() : go(index + 1);
    else if (event.key === "ArrowLeft") go(index - 1);
  }

  card.addEventListener("click", (event) => {
    if (event.target.closest("[data-tour-close], [data-tour-skip]")) close();
    else if (event.target.closest("[data-tour-prev]")) go(index - 1);
    else if (event.target.closest("[data-tour-next]")) index === steps.length - 1 ? close() : go(index + 1);
  });

  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule, true);
  document.addEventListener("keydown", onKey);
  // Some targets move on their own (the yarn ball, panels that animate open): follow them with the spotlight
  const ticker = setInterval(() => position({ moveCard: false }), 200);

  active = { close };
  go(0);
}
