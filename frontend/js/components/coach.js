/**
 * Layer 2: MichiCode as a teacher, with a spotlight. Everything is in shadow except what you have
 * to use in the current step (a block to drag, a gap to type in, a button...). Clicks outside the
 * lit area are blocked, so the student does exactly the step MichiCode is explaining. Action steps
 * only move on when the action is really done (checked by the page).
 */
import { MASCOT } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { html, qs, render } from "../utils/dom.js";

const PAD = 10;

export function createCoach({ onSkip } = {}) {
  const root = document.createElement("div");
  root.className = "coach";
  root.hidden = true;
  root.innerHTML = `<div class="coach__shade" data-side="top"></div><div class="coach__shade" data-side="left"></div>
    <div class="coach__shade" data-side="right"></div><div class="coach__shade" data-side="bottom"></div>
    <div class="coach__ring"></div><div class="coach__bubble" role="dialog" aria-live="polite"></div>`;
  document.body.append(root);
  const shades = [...root.querySelectorAll(".coach__shade")];
  const ring = qs(".coach__ring", root);
  const bubble = qs(".coach__bubble", root);
  let step = null;
  let raf = 0;

  function rectOf(selectors) {
    const rects = selectors.flatMap((s) => [...document.querySelectorAll(s)]).filter((el) => el.offsetParent || el.getClientRects().length).map((el) => el.getBoundingClientRect());
    if (!rects.length) return null;
    const r = {
      left: Math.min(...rects.map((x) => x.left)) - PAD,
      top: Math.min(...rects.map((x) => x.top)) - PAD,
      right: Math.max(...rects.map((x) => x.right)) + PAD,
      bottom: Math.max(...rects.map((x) => x.bottom)) + PAD,
    };
    return { ...r, width: r.right - r.left, height: r.bottom - r.top };
  }

  function layout() {
    if (!step) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r = step.targets?.length ? rectOf(step.targets) : null;
    const hole = r ?? { left: vw / 2, top: vh / 2, right: vw / 2, bottom: vh / 2, width: 0, height: 0 };
    const [top, left, right, bottom] = shades;
    Object.assign(top.style, { left: "0px", top: "0px", width: `${vw}px`, height: `${Math.max(0, hole.top)}px` });
    Object.assign(bottom.style, { left: "0px", top: `${hole.bottom}px`, width: `${vw}px`, height: `${Math.max(0, vh - hole.bottom)}px` });
    Object.assign(left.style, { left: "0px", top: `${hole.top}px`, width: `${Math.max(0, hole.left)}px`, height: `${hole.height}px` });
    Object.assign(right.style, { left: `${hole.right}px`, top: `${hole.top}px`, width: `${Math.max(0, vw - hole.right)}px`, height: `${hole.height}px` });
    ring.hidden = !r;
    if (r) Object.assign(ring.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    // Bubble: below the lit area if there is room, otherwise above, otherwise centred
    const bw = Math.min(380, vw - 32);
    const bh = bubble.offsetHeight || 180;
    let bx = r ? Math.min(Math.max(16, r.left), vw - bw - 16) : (vw - bw) / 2;
    let by;
    if (!r) by = (vh - bh) / 2;
    else if (r.bottom + bh + 16 < vh) by = r.bottom + 12;
    else if (r.top - bh - 16 > 0) by = r.top - bh - 12;
    else {
      by = Math.max(16, vh - bh - 16);
      bx = r.left > vw / 2 ? 16 : vw - bw - 16;
    }
    Object.assign(bubble.style, { left: `${bx}px`, top: `${by}px`, width: `${bw}px` });
    raf = requestAnimationFrame(layout);
  }

  function show(next) {
    step = next;
    root.hidden = false;
    render(
      bubble,
      html`<div class="coach__head">
          <img src="${MASCOT.face.normal}" alt="" width="44" height="44">
          <div><span class="coach__step">${t("tutorialRun.stepOf", { n: next.index + 1, total: next.total })}</span><strong>${next.title}</strong></div>
        </div>
        <p class="coach__text">${next.text}</p>
        ${next.action ? html`<p class="coach__todo">👉 ${t("tutorialRun.doIt")}</p>` : ""}
        <div class="coach__actions">
          <button type="button" class="btn btn--ghost btn--sm" data-coach-skip>${t("tutorialRun.skip")}</button>
          ${next.action ? "" : html`<button type="button" class="btn btn--primary btn--sm" data-coach-next>${next.nextLabel ?? t("tutorialRun.next")}</button>`}
        </div>`,
    );
    bubble.classList.remove("is-done");
    cancelAnimationFrame(raf);
    layout();
    qs("[data-coach-next]", bubble)?.focus();
  }

  bubble.addEventListener("click", (event) => {
    if (event.target.closest("[data-coach-next]")) step?.onNext?.();
    if (event.target.closest("[data-coach-skip]")) onSkip?.();
  });

  return {
    show,
    /** Visual confirmation when an action step is completed */
    done() {
      bubble.classList.add("is-done");
    },
    hide() {
      step = null;
      cancelAnimationFrame(raf);
      root.hidden = true;
    },
  };
}
