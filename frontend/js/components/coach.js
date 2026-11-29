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
    // Bubble: the first place where it fits entirely without covering the lit area:
    // below, above, right, left; otherwise the corner farthest from it
    const bw = Math.min(380, vw - 32);
    const bh = bubble.offsetHeight || 220;
    const M = 12;
    const clampX = (x) => Math.min(Math.max(16, x), vw - bw - 16);
    const clampY = (y) => Math.min(Math.max(16, y), vh - bh - 16);
    let bx = (vw - bw) / 2;
    let by = (vh - bh) / 2;
    if (r) {
      const options = [
        { ok: r.bottom + M + bh <= vh - 8, x: clampX(r.left), y: r.bottom + M },
        { ok: r.top - M - bh >= 8, x: clampX(r.left), y: r.top - M - bh },
        { ok: r.right + M + bw <= vw - 8, x: r.right + M, y: clampY(r.top) },
        { ok: r.left - M - bw >= 8, x: r.left - M - bw, y: clampY(r.top) },
      ];
      // Big lit areas (the whole board, the whole code): inside, in their empty top-right corner
      if (step.place === "inside") {
        // a corner of the lit area that doesn't cover what has to be used (step.avoid)
        const avoid = (step.avoid ?? []).flatMap((sel) => [...document.querySelectorAll(sel)]).map((el) => el.getBoundingClientRect());
        const free = (x, y) => avoid.every((a) => x + bw <= a.left || x >= a.right || y + bh <= a.top || y >= a.bottom);
        const corners = [
          [clampX(r.right - bw - 16), clampY(r.top + 16)],
          [clampX(r.right - bw - 16), clampY(r.bottom - bh - 16)],
          [clampX(r.left + 16), clampY(r.bottom - bh - 16)],
          [clampX(r.left + 16), clampY(r.top + 16)],
        ];
        let corner = corners.find(([x, y]) => free(x, y));
        // No free corner: any free spot inside the lit area (e.g. between the program and the loose block)
        for (let y = r.top + 16; !corner && y + bh <= r.bottom - 8; y += 20) {
          for (let x = r.right - bw - 16; !corner && x >= r.left + 16; x -= 30) if (free(x, y)) corner = [x, y];
        }
        corner ??= corners[0];
        options.unshift({ ok: true, x: corner[0], y: corner[1] });
      }
      const best = options.find((o) => o.ok);
      if (best) ({ x: bx, y: by } = best);
      else {
        bx = r.left + r.width / 2 > vw / 2 ? 16 : vw - bw - 16;
        by = r.top + r.height / 2 > vh / 2 ? 16 : vh - bh - 16;
      }
    }    Object.assign(bubble.style, { left: `${bx}px`, top: `${by}px`, width: `${bw}px` });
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
    // Bring what has to be used into view (e.g. a palette family below the visible area)
    const first = next.targets?.map((sel) => document.querySelector(sel)).find(Boolean);
    first?.scrollIntoView({ block: "nearest", inline: "nearest" });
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
