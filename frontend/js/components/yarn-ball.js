/**
 * Layer 2: interactive yarn ball fixed to the bottom of the viewport.
 *
 * It keeps rolling on its own (wander + bounce at the edges), leaves a loose thread behind
 * and can be clicked (hop), dragged and thrown. Pauses when the tab is hidden, stays still
 * with prefers-reduced-motion and can be switched off in Settings.
 * Pages can restrict its track to an element with [data-yarn-track] (e.g. the workspace).
 */
import { t } from "../i18n/index.js";
import { getSettings, onSettingsChange } from "../services/settings.service.js";
import { fromHtml, html } from "../utils/dom.js";
import { YarnBall } from "./ui.js";

const R = 19; // radius in px
const GRAVITY = 2200;
const TRAIL_MS = 1400;

export function mountYarnBall() {
  let instance = null;
  const start = () => {
    if (!instance && getSettings().yarnBall) instance = createYarnBall();
  };
  const stop = () => {
    instance?.destroy();
    instance = null;
  };
  start();
  onSettingsChange((s) => (s.yarnBall ? start() : stop()));
}

function createYarnBall() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = fromHtml(html`
    <div class="yarn-runner">
      <svg class="yarn-runner__thread" aria-hidden="true"><path d=""/></svg>
      <button type="button" class="yarn-runner__ball" data-tour="yarn" aria-label="${t("yarn.label")}" title="${t("yarn.title")}">
        ${YarnBall({ color: "sky", size: R * 2 })}
      </button>
    </div>`);
  document.body.append(root);

  const ball = root.querySelector(".yarn-runner__ball");
  const threadPath = root.querySelector("path");
  const threadSvg = root.querySelector(".yarn-runner__thread");

  const state = { x: 80, y: 0, vx: 55, vy: 0, angle: 0, dir: 1, nextTurn: 8000, dragging: false };
  let bounds = { left: 0, right: window.innerWidth };
  let trail = [];
  let last = performance.now();
  let frame = 0;
  let boundsTimer = 0;
  let drag = null;

  function computeBounds() {
    const track = document.querySelector("[data-yarn-track]");
    const rect = track ? track.getBoundingClientRect() : { left: 0, right: window.innerWidth };
    let right = rect.right;
    // Keep clear of the FAQ chat launcher in the bottom-right corner
    const launcher = document.querySelector(".chatbot__launcher");
    if (launcher && launcher.offsetParent !== null) right = Math.min(right, launcher.getBoundingClientRect().left - 8);
    bounds = { left: rect.left + R + 6, right: Math.max(rect.left + R * 4, right - R - 6) };
    state.x = Math.min(Math.max(state.x, bounds.left), bounds.right);
    threadSvg.setAttribute("viewBox", `0 0 ${window.innerWidth} 60`);
  }

  function hop(boost = 1) {
    state.vy = 620 * boost;
    state.vx += state.dir * 180 * boost;
    ball.classList.remove("is-wobbling");
    void ball.offsetWidth;
    ball.classList.add("is-wobbling");
  }

  function step(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (!state.dragging) {
      if (!reduced) {
        // Wander: ease towards a gentle cruising speed, turning around now and then
        state.nextTurn -= dt * 1000;
        if (state.nextTurn <= 0) {
          state.dir *= -1;
          state.nextTurn = 6000 + Math.random() * 7000;
        }
        const target = state.dir * 55;
        const onGround = state.y <= 0.5;
        state.vx += (target - state.vx) * (onGround ? 0.9 : 0.15) * dt;
      } else {
        state.vx *= 1 - Math.min(1, 3 * dt);
      }

      // Vertical motion (hops and throws)
      if (state.y > 0 || state.vy > 0) {
        state.vy -= GRAVITY * dt;
        state.y += state.vy * dt;
        if (state.y <= 0) {
          state.y = 0;
          state.vy = Math.abs(state.vy) > 220 ? -state.vy * 0.42 : 0;
        }
      }

      state.x += state.vx * dt;
      if (state.x < bounds.left) {
        state.x = bounds.left;
        state.vx = Math.abs(state.vx) * 0.8;
        state.dir = 1;
      } else if (state.x > bounds.right) {
        state.x = bounds.right;
        state.vx = -Math.abs(state.vx) * 0.8;
        state.dir = -1;
      }
    }

    state.angle += (state.vx * dt) / R;
    ball.style.transform = `translate3d(${state.x - R}px, ${-state.y}px, 0)`;
    ball.firstElementChild.style.transform = `rotate(${state.angle}rad)`;

    // Loose thread trailing on the floor behind the ball
    trail.push({ x: state.x, y: state.y, t: now });
    trail = trail.filter((p) => now - p.t < TRAIL_MS);
    drawThread(now);

    frame = requestAnimationFrame(step);
  }

  function drawThread(now) {
    const floor = 60 - 4;
    const points = trail.map((p, i) => {
      const age = (now - p.t) / TRAIL_MS;
      const sag = Math.sin(i * 0.35 + now / 600) * 2.5 * age;
      return [p.x, floor - Math.max(0, p.y * (1 - age)) * 0.6 - R * (1 - age) * 0.15 + sag];
    });
    points.push([state.x, floor - R + 4 - state.y]);
    if (points.length < 2) return;
    let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      d += ` Q${x0.toFixed(1)} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`;
    }
    threadPath.setAttribute("d", d);
  }

  // Pointer: click = hop, drag = throw
  ball.addEventListener("pointerdown", (event) => {
    ball.setPointerCapture(event.pointerId);
    drag = { startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, lastT: performance.now(), vx: 0, vy: 0, moved: false };
  });
  ball.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const now = performance.now();
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6) {
      drag.moved = true;
      state.dragging = true;
      ball.classList.add("is-dragging");
    }
    if (drag.moved) {
      const dtm = Math.max(now - drag.lastT, 1) / 1000;
      drag.vx = dx / dtm;
      drag.vy = dy / dtm;
      state.x = Math.min(Math.max(event.clientX, bounds.left), bounds.right);
      state.y = Math.max(0, window.innerHeight - event.clientY - R - 4);
    }
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = now;
  });
  const release = () => {
    if (!drag) return;
    if (drag.moved) {
      state.vx = Math.max(-1600, Math.min(1600, drag.vx));
      state.vy = Math.max(-200, Math.min(1400, -drag.vy));
      state.dir = state.vx >= 0 ? 1 : -1;
    } else {
      hop();
    }
    state.dragging = false;
    ball.classList.remove("is-dragging");
    drag = null;
  };
  ball.addEventListener("pointerup", release);
  ball.addEventListener("pointercancel", release);
  ball.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      hop(1.1);
    }
  });

  const onVisibility = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", computeBounds);
  document.addEventListener("kpc:layout-change", computeBounds);
  boundsTimer = setInterval(computeBounds, 1000);

  computeBounds();
  state.x = bounds.left + 40;
  frame = requestAnimationFrame(step);

  return {
    destroy() {
      cancelAnimationFrame(frame);
      clearInterval(boundsTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", computeBounds);
      document.removeEventListener("kpc:layout-change", computeBounds);
      root.remove();
    },
  };
}
