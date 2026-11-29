/** Classroom section (teacher only): students, their real progress, recognition and shortcuts. */
import { icon } from "../../../components/icons.js";
import { Avatar, ProgressBar } from "../../../components/ui.js";
import { UserName } from "../../../components/user-name.js";
import { t } from "../../../i18n/index.js";
import { classroomOverview, isOnline } from "../../../services/supervision.service.js";
import { ONLINE_EVENT } from "../../../components/workspace/online-badge.js";
import { html, render } from "../../../utils/dom.js";

const OnlinePill = (id) => html` <a class="online-pill" href="#live" data-live-student="${id}" title="${t("online.watch")}"><span class="online-badge__dot"></span>${t("online.label")}</a>`;
import { SectionHeader, StatusBadge } from "./shared.js";

export async function renderStudents(el, ctx) {
  const rows = ctx.classroom.studentRows;
  let overview = null;
  try {
    overview = await classroomOverview(ctx.course.id);
  } catch {
    overview = null;
  }
  const byId = new Map((overview?.students ?? []).map((s) => [s.id, s]));
  const live = new Map((overview?.sessions ?? []).filter(isOnline).map((s) => [s.student, s]));
  const challenges = overview?.exercises.length ?? 0;

  render(
    el,
    html`${SectionHeader({ id: "students", title: t("ws.nav.students"), subtitle: t("common.studentsCount", { count: rows.length }) })}
    <div class="card table-wrap">
      <table class="table">
        <caption class="sr-only">${t("students.caption")}</caption>
        <thead><tr><th scope="col">${t("students.student")}</th><th scope="col">${t("students.state")}</th><th scope="col">${t("students.challenges")}</th><th scope="col">${t("students.progress")}</th><th scope="col"><span class="sr-only">${t("students.actions")}</span></th></tr></thead>
        <tbody>${rows.map((r) => {
          const info = byId.get(r.id);
          const passed = info ? Object.values(info.results).filter((x) => x.passed).length : 0;
          const session = live.get(r.id);
          return html`<tr>
            <td><span class="who">${Avatar({ ...r, cosmetics: info?.cosmetics })} ${UserName(r.name, info?.badge, { cosmetics: info?.cosmetics })}</span><span data-online-slot="${r.id}">${session ? OnlinePill(r.id) : ""}</span></td>
            <td>${StatusBadge(r.current)}</td>
            <td>${passed}/${challenges}</td>
            <td>${ProgressBar(r.progress, { label: t("students.progressOf", { name: r.name }) })}</td>
            <td class="nowrap">
              <a class="btn btn--ghost btn--sm" href="#live" data-live-student="${r.id}" title="${t("live.watch")}">${icon("live")}<span class="sr-only">${t("live.watch")}</span></a>
              <a class="btn btn--ghost btn--sm" href="#history" data-history-student="${r.id}" title="${t("history.title")}">${icon("history")}<span class="sr-only">${t("history.title")}</span></a>
            </td>
          </tr>`;
        })}</tbody>
      </table>
    </div>`,
  );

  // The red "Online" pills follow the header badge (Realtime + heartbeat) without reloading
  const slots = [...el.querySelectorAll("[data-online-slot]")];
  const onOnline = (event) => {
    if (!slots[0]?.isConnected) {
      window.removeEventListener(ONLINE_EVENT, onOnline);
      return;
    }
    const ids = new Set(event.detail);
    slots.forEach((slot) => render(slot, ids.has(slot.dataset.onlineSlot) ? OnlinePill(slot.dataset.onlineSlot) : ""));
  };
  window.addEventListener(ONLINE_EVENT, onOnline);

  el.onclick = (event) => {
    const liveLink = event.target.closest("[data-live-student]");
    if (liveLink) {
      event.preventDefault();
      ctx.openLive?.(liveLink.dataset.liveStudent);
      return;
    }
    const hist = event.target.closest("[data-history-student]");
    if (hist) {
      event.preventDefault();
      ctx.openHistory?.(hist.dataset.historyStudent);
    }
  };
}
