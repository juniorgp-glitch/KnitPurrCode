/**
 * Classroom section (teacher only): real-time supervision. Shows who is working right now and,
 * for the selected student, their blocks, code, compiler errors, last output and MichiCode
 * conversation, updated through Supabase Realtime (RLS: only this classroom's teacher).
 */
import { InlineLoader } from "../../../components/yarn-loader.js";
import { mountStudentScreen } from "../../../components/live/student-screen.js";
import { Avatar } from "../../../components/ui.js";
import { UserName } from "../../../components/user-name.js";
import { t } from "../../../i18n/index.js";
import { errorMessage } from "../../../services/auth.service.js";
import { classroomOverview, isActive, isOnline, liveSession, watchClassroom, watchMessages } from "../../../services/supervision.service.js";
import { html, qs, render } from "../../../utils/dom.js";
import { timeAgo } from "../../../utils/text.js";
import { Empty, SectionHeader } from "./shared.js";

let cleanups = [];
let detail = null;
function cleanup() {
  detail?.destroy?.();
  detail = null;
  cleanups.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
  cleanups = [];
}

export async function renderLive(el, ctx) {
  cleanup();
  let overview;
  try {
    overview = await classroomOverview(ctx.course.id);
  } catch (error) {
    render(el, html`${SectionHeader({ id: "live", title: t("ws.nav.live"), subtitle: t("live.subtitle") })}<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
    return;
  }
  const titles = new Map(overview.exercises.map((e) => [e.slug, e.title]));
  const badges = new Map(overview.students.map((s) => [s.id, s.badge]));
  const sessions = new Map(overview.sessions.map((s) => [s.id, s]));
  let selectedId = null;
  const wanted = ctx.consumeLiveStudent?.();
  if (wanted) selectedId = [...sessions.values()].filter((s) => s.student === wanted).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.id ?? null;

  render(
    el,
    html`${SectionHeader({ id: "live", title: t("ws.nav.live"), subtitle: t("live.subtitle") })}
    <div class="live-status" role="status"><span class="live-status__dot"></span><span data-live-state>${t("live.connecting")}</span></div>
    <div class="live">
      <div class="live__list card" aria-label="${t("live.sessions")}"></div>
      <div class="live__detail"></div>
    </div>`,
  );
  const listEl = qs(".live__list", el);
  const detailEl = qs(".live__detail", el);
  const stateEl = qs("[data-live-state]", el);

  const title = (slug) => titles.get(slug) ?? (slug.startsWith("project:") ? t("live.project") : slug);

  function renderList() {
    const items = [...sessions.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (!items.length) {
      render(listEl, Empty({ text: t("live.empty"), mood: "thinking" }));
      return;
    }
    render(
      listEl,
      html`<ul class="live-list">${items.map(
        (s) => html`<li><button type="button" class="live-item ${s.id === selectedId ? "is-selected" : ""}" data-session="${s.id}">
          ${Avatar({ name: s.studentName })}
          <span class="live-item__text"><strong>${UserName(s.studentName, badges.get(s.student))}</strong><span class="small muted">${title(s.exercise)}</span></span>
          <span class="live-item__meta">
            ${isOnline(s) ? html`<span class="online-pill"><span class="online-badge__dot"></span>${t("online.label")}</span>` : isActive(s) ? html`<span class="live-dot">${t("live.activeNow")}</span>` : html`<span class="small muted">${timeAgo(s.updatedAt)}</span>`}
            <span class="badge badge--${s.status === "passed" ? "ok" : s.errors ? "danger" : s.status === "failed" ? "warn" : "plain"}">${s.errors ? t("live.errors", { count: s.errors }) : t(`live.status.${s.status}`)}</span>
          </span>
        </button></li>`,
      )}</ul>`,
    );
  }

  async function openSession(id) {
    selectedId = id;
    renderList();
    detail?.destroy?.();
    render(detailEl, InlineLoader());
    let data;
    try {
      data = await liveSession(id);
    } catch (error) {
      render(detailEl, html`<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
      return;
    }
    // Mirror of the student's screen, updated in real time
    const screen = mountStudentScreen(detailEl, data, {
      title: title(data.exercise),
      badge: badges.get(data.student),
      onHistory: () => ctx.openHistory?.(data.student, data.exercise.startsWith("project:") ? undefined : data.exercise),
    });
    watchMessages(id, (m) => screen.addMessage(m))
      .then((stop) => cleanups.push(stop))
      .catch(() => {});
    detail = { id, update: (row) => screen.update(row), destroy: () => screen.destroy() };
  }
  listEl.addEventListener("click", (event) => {
    const item = event.target.closest("[data-session]");
    if (item) openSession(item.dataset.session);
  });

  renderList();
  // "Online" fades out by itself when the heartbeat stops
  const tick = setInterval(renderList, 5000);
  cleanups.push(() => clearInterval(tick));
  if (selectedId) openSession(selectedId);
  else render(detailEl, Empty({ text: t("live.pick"), mood: "normal" }));

  try {
    const stop = await watchClassroom(overview.classroomId, {
      onSession(row) {
        const person = overview.students.find((s) => s.id === sessions.get(row.id)?.student) ?? null;
        const previous = sessions.get(row.id);
        sessions.set(row.id, {
          id: row.id,
          student: previous?.student ?? person?.id ?? "",
          studentName: previous?.studentName ?? person?.name ?? "",
          exercise: row.exercise_slug,
          lang: row.lang,
          status: row.status,
          errors: (row.diagnostics ?? []).filter((d) => d.severity === "error").length,
          updatedAt: row.updated_at,
        });
        if (!previous) {
          // A new session: reload names from the server (keeps RLS-filtered data only)
          classroomOverview(ctx.course.id).then((fresh) => {
            fresh.sessions.forEach((s) => sessions.set(s.id, s));
            renderList();
          }).catch(() => {});
        }
        renderList();
        if (detail?.id === row.id) detail.update(row);
      },
      onStatus(status) {
        el.querySelector(".live-status")?.setAttribute("data-state", status);
        stateEl.textContent = t(`live.connection.${status}`);
      },
    });
    cleanups.push(stop);
  } catch {
    stateEl.textContent = t("live.connection.offline");
  }
}

export const stopLive = cleanup;
