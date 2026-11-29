/**
 * Layer 2: teacher's red "Online" button in the classroom header. Shows who is working in the
 * editor right now (Supabase Realtime + a heartbeat from the student's editor) and opens their
 * live view in one click. Visible from every section of the classroom.
 */
import { t } from "../../i18n/index.js";
import { classroomOverview, isOnline, watchClassroom } from "../../services/supervision.service.js";
import { html, render } from "../../utils/dom.js";

export const ONLINE_EVENT = "kpc:online";
let current = [];
/** Students (ids as the API returns them) online right now, as last seen by the header badge. */
export const onlineStudents = () => current;

export async function mountOnlineBadge(el, { course, onOpen }) {
  let overview;
  try {
    overview = await classroomOverview(course.id);
  } catch {
    return () => {};
  }
  const names = new Map(overview.students.map((s) => [s.id, s.name]));
  const sessions = new Map(overview.sessions.map((s) => [s.id, { student: s.student, updatedAt: s.updatedAt }]));
  let open = false;

  function reload() {
    classroomOverview(course.id)
      .then((fresh) => {
        fresh.students.forEach((s) => names.set(s.id, s.name));
        fresh.sessions.forEach((s) => sessions.set(s.id, { student: s.student, updatedAt: s.updatedAt }));
        paint();
      })
      .catch(() => {});
  }

  function online() {
    const latest = new Map();
    sessions.forEach((s) => {
      if (!s.student || !isOnline(s)) return;
      const prev = latest.get(s.student);
      if (!prev || prev.updatedAt < s.updatedAt) latest.set(s.student, s);
    });
    return [...latest.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  function paint() {
    const list = online();
    current = list.map((s) => s.student);
    window.dispatchEvent(new CustomEvent(ONLINE_EVENT, { detail: current }));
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
            ${list.map((s) => html`<button type="button" class="online-menu__item" role="menuitem" data-online-student="${s.student}">
              <span class="online-badge__dot"></span><strong>${names.get(s.student) ?? "?"}</strong><span class="online-menu__go">${t("online.watch")}</span>
            </button>`)}
          </div>`
        : ""}`,
    );
  }

  el.addEventListener("click", (event) => {
    const pick = event.target.closest("[data-online-student]");
    if (pick) {
      open = false;
      paint();
      onOpen(pick.dataset.onlineStudent);
      return;
    }
    if (event.target.closest("[data-online-toggle]")) {
      const list = online();
      // One student online: go straight to their live view
      if (list.length === 1) onOpen(list[0].student);
      else {
        open = !open;
        paint();
      }
    }
  });

  paint();
  const tick = setInterval(paint, 5000);
  let stop = () => {};
  try {
    stop = await watchClassroom(overview.classroomId, {
      onSession(row) {
        // Realtime rows carry internal ids: the student is resolved through the session id
        const known = sessions.get(row.id);
        if (known?.student) {
          known.updatedAt = row.updated_at;
          paint();
          return;
        }
        sessions.set(row.id, { student: null, updatedAt: row.updated_at });
        reload();
      },
      onStatus() {},
    });
  } catch {
    // Realtime unavailable: the periodic refresh below keeps the badge roughly up to date
  }
  const refresh = setInterval(reload, 30000);
  return () => {
    clearInterval(tick);
    clearInterval(refresh);
    stop?.();
  };
}
