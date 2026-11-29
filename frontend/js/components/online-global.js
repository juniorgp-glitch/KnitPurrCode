/**
 * Layer 2: teacher's red "Online" button in the top bar of every page (dashboard, profile,
 * settings). Lists the students working in the editor right now in ANY of the teacher's
 * classrooms; one click opens that student's screen live.
 */
import * as staffApi from "../api/staff.api.js";
import { ROUTES } from "../config/constants.js";
import { loc, t } from "../i18n/index.js";
import { html, render } from "../utils/dom.js";

export function mountOnlineGlobal(el) {
  let list = [];
  let open = false;

  const href = (s) => `${ROUTES.classroom}?id=${encodeURIComponent(s.course)}&student=${encodeURIComponent(s.student)}#live`;

  function paint() {
    if (!list.length) {
      open = false;
      render(el, html`<span class="online-badge online-badge--off" title="${t("online.noneTitle")}"><span class="online-badge__dot"></span>${t("online.none")}</span>`);
      return;
    }
    render(
      el,
      html`<button type="button" class="online-badge" data-online-toggle aria-expanded="${String(open)}" title="${t("online.title")}">
        <span class="online-badge__dot"></span>${t("online.count", { count: list.length })}
      </button>
      ${open
        ? html`<div class="online-menu" role="menu">
            ${list.map((s) => html`<a class="online-menu__item" role="menuitem" href="${href(s)}">
              <span class="online-badge__dot"></span>
              <span><strong>${s.name}</strong><br><span class="small muted">${s.exerciseTitle ? loc(s.exerciseTitle) : s.exercise}</span></span>
              <span class="online-menu__go">${t("online.watch")}</span>
            </a>`)}
          </div>`
        : ""}`,
    );
  }

  el.addEventListener("click", (event) => {
    if (!event.target.closest("[data-online-toggle]")) return;
    if (list.length === 1) location.assign(href(list[0]));
    else {
      open = !open;
      paint();
    }
  });
  document.addEventListener("click", (event) => {
    if (open && !el.contains(event.target)) {
      open = false;
      paint();
    }
  });

  async function poll() {
    if (document.hidden) return;
    try {
      list = (await staffApi.onlineNow()).students;
      paint();
    } catch {
      // keep the last state
    }
  }
  paint();
  poll();
  setInterval(poll, 8000);
  document.addEventListener("visibilitychange", poll);
}
