/**
 * Classroom section: Assignments — graded challenges with due dates. Students open them in the
 * solution editor (status comes from their real submissions); teachers see who passed.
 */
import { icon } from "../../../components/icons.js";
import { openModal } from "../../../components/modal.js";
import { LevelBadge } from "../../../components/solve/brief.js";
import { Avatar, Badge } from "../../../components/ui.js";
import { ROUTES } from "../../../config/constants.js";
import { t } from "../../../i18n/index.js";
import { html, qsa, render } from "../../../utils/dom.js";
import { DueBadge, Empty, SectionHeader, StatusBadge } from "./shared.js";

const solveUrl = (a) => `${ROUTES.solve}?exercise=${encodeURIComponent(a.exerciseId)}`;

export function renderAssignments(el, ctx) {
  const { isTeacher, classroom } = ctx;
  const assignments = classroom.assignments;
  let tab = "pending";

  const filtered = () =>
    isTeacher ? assignments : assignments.filter((a) => (tab === "pending" ? a.status !== "completed" : a.status === "completed"));

  const Item = (a) => html`<li class="card activity">
    <span class="card__icon ${isTeacher ? "" : "card__icon--green"}">${icon("clipboard")}</span>
    <div>
      <h3>${a.title}</h3>
      <p>${a.description}</p>
      <div class="activity__meta">
        ${LevelBadge(a.difficulty)} ${Badge(a.concept, "info")} ${DueBadge(a)}
        ${isTeacher
          ? html`${Badge(t("assignments.submittedCount", { done: a.completed, total: a.total }), "ok")}${a.stuck ? Badge(t("assignments.stuckCount", { count: a.stuck }), "warn") : ""}`
          : StatusBadge(a.status)}
      </div>
    </div>
    <div class="activity__actions">
      ${isTeacher
        ? html`<button type="button" class="btn btn--outline btn--sm" data-assignment="${a.id}">${t("assignments.viewSubmissions")}</button>`
        : html`<a class="btn ${a.status === "completed" ? "btn--outline" : "btn--primary"} btn--sm" href="${solveUrl(a)}">${icon("blocks")} ${a.status === "completed" ? t("assignments.review") : a.status === "not_started" ? t("assignments.start") : t("assignments.continue")}</a>`}
    </div>
  </li>`;

  const draw = () => {
    const list = filtered();
    render(
      el,
      html`${SectionHeader({ id: "assignments", title: t("ws.nav.assignments"), subtitle: isTeacher ? t("assignments.subtitleTeacher") : t("assignments.subtitle") })}
      ${isTeacher
        ? ""
        : html`<div class="tabs" role="tablist" aria-label="${t("assignments.filter")}">
            <button type="button" role="tab" data-tab="pending" aria-selected="${String(tab === "pending")}">${t("assignments.pending")} (${assignments.filter((a) => a.status !== "completed").length})</button>
            <button type="button" role="tab" data-tab="done" aria-selected="${String(tab === "done")}">${t("assignments.done")} (${assignments.filter((a) => a.status === "completed").length})</button>
          </div>`}
      ${list.length ? html`<ul class="activity-list">${list.map(Item)}</ul>` : Empty({ text: tab === "pending" ? t("assignments.allDone") : t("assignments.noneDone"), mood: tab === "pending" ? "normal" : "thinking" })}`,
    );
  };

  function openSubmissions(a) {
    openModal({
      title: a.title,
      size: "wide",
      content: html`<div class="activity__meta">${LevelBadge(a.difficulty)} ${Badge(a.concept, "info")} ${DueBadge(a)}</div>
        <p style="margin-top:var(--space-4)">${a.description}</p>
        <h3 class="h4">${t("assignments.submissions")}</h3>
        <ul class="people submissions">${a.statuses.map(
          (s) => html`<li>${Avatar(s.student)}<span>${s.student.name}</span>${StatusBadge(s.status)}
            <a class="btn btn--ghost btn--sm" href="#history" data-history-student="${s.student.id}" data-history-exercise="${a.exerciseId}">${icon("history")} ${t("assignments.versions")}</a></li>`,
        )}</ul>
        <div class="btn-row"><a class="btn btn--outline" href="${solveUrl(a)}">${icon("blocks")} ${t("practice.try")}</a><button type="button" class="btn btn--ghost" data-close>${t("common.close")}</button></div>`,
      onOpen(dialog, close) {
        dialog.addEventListener("click", (event) => {
          const link = event.target.closest("[data-history-student]");
          if (!link) return;
          event.preventDefault();
          close();
          ctx.openHistory?.(link.dataset.historyStudent, link.dataset.historyExercise);
        });
      },
    });
  }

  el.onclick = (event) => {
    const tabBtn = event.target.closest("[data-tab]");
    if (tabBtn) {
      tab = tabBtn.dataset.tab;
      draw();
      qsa("[data-tab]", el).find((b) => b.dataset.tab === tab)?.focus();
      return;
    }
    const btn = event.target.closest("[data-assignment]");
    if (btn) openSubmissions(assignments.find((a) => a.id === btn.dataset.assignment));
  };

  draw();
  const deepLink = new URLSearchParams(location.search).get("activity");
  const target = assignments.find((a) => a.id === deepLink);
  if (target) {
    history.replaceState(null, "", `${location.pathname}?id=${ctx.course.id}${location.hash}`);
    if (isTeacher) openSubmissions(target);
    else location.assign(solveUrl(target));
  }
}
