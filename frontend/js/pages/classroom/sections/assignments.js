/** Classroom section: Assignments — graded block exercises with due dates, submit (student) / submissions (teacher). */
import { icon } from "../../../components/icons.js";
import { openModal } from "../../../components/modal.js";
import { toast } from "../../../components/toast.js";
import { Avatar, Badge, BlockPreview } from "../../../components/ui.js";
import { t } from "../../../i18n/index.js";
import { difficultyLabel, startActivity, submitActivity } from "../../../services/classroom.service.js";
import { html, qs, qsa, render } from "../../../utils/dom.js";
import { DueBadge, Empty, SectionHeader, StatusBadge } from "./shared.js";

export function renderAssignments(el, ctx) {
  const { user, isTeacher, classroom } = ctx;
  const assignments = classroom.assignments;
  let tab = "pending";

  const filtered = () =>
    isTeacher
      ? assignments
      : assignments.filter((a) => (tab === "pending" ? a.status !== "completed" : a.status === "completed"));

  const Item = (a) => html`<li class="card activity">
    <span class="card__icon ${isTeacher ? "" : "card__icon--green"}">${icon("clipboard")}</span>
    <div>
      <h3>${a.title}</h3>
      <p>${a.description}</p>
      <div class="activity__meta">
        ${Badge(a.concept, "info")} ${Badge(difficultyLabel(a.difficulty), "plain")} ${DueBadge(a)}
        ${isTeacher
          ? html`${Badge(t("assignments.submittedCount", { done: a.completed, total: a.total }), "ok")}${a.stuck ? Badge(t("assignments.stuckCount", { count: a.stuck }), "warn") : ""}`
          : StatusBadge(a.status)}
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" data-assignment="${a.id}">${isTeacher ? t("assignments.viewSubmissions") : t("assignments.open")}</button>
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

  function openAssignment(a) {
    openModal({
      title: a.title,
      size: "wide",
      content: html`<div class="activity__meta">${Badge(a.concept, "info")} ${Badge(difficultyLabel(a.difficulty), "plain")} ${DueBadge(a)}</div>
        <p style="margin-top:var(--space-4)">${a.description}</p>
        <div class="activity-detail__blocks">${BlockPreview(a.blocks)}</div>
        ${isTeacher
          ? html`<h3 class="h4">${t("assignments.submissions")}</h3>
            <ul class="people submissions">${a.statuses.map((s) => html`<li>${Avatar(s.student)}<span>${s.student.name}</span>${StatusBadge(s.status)}</li>`)}</ul>`
          : html`<p class="muted small">${t("assignments.hint")}</p>
            <div class="btn-row">
              ${a.status === "not_started" ? html`<button type="button" class="btn btn--primary" data-start autofocus>${icon("play")} ${t("assignments.start")}</button>` : ""}
              ${a.status === "in_progress" || a.status === "stuck" ? html`<button type="button" class="btn btn--accent" data-submit autofocus>${icon("upload")} ${t("assignments.submit")}</button>` : ""}
              ${a.status !== "completed" ? html`<button type="button" class="btn btn--outline" data-ask>${icon("chat")} ${t("assignments.askTutor")}</button>` : html`<span class="badge badge--ok">${icon("checkCircle")} ${t("assignments.submitted")}</span>`}
            </div>`}`,
      onOpen(dialog, close) {
        qs("[data-start]", dialog)?.addEventListener("click", async () => {
          await startActivity(a.id, user);
          a.status = "in_progress";
          close();
          toast(t("assignments.started"));
          draw();
        });
        qs("[data-submit]", dialog)?.addEventListener("click", async () => {
          await submitActivity(a.id, user);
          a.status = "completed";
          close();
          toast(t("assignments.submittedToast"));
          draw();
        });
        qs("[data-ask]", dialog)?.addEventListener("click", () => {
          close();
          ctx.askTutor({ title: a.title });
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
    if (btn) openAssignment(assignments.find((a) => a.id === btn.dataset.assignment));
  };

  draw();
  const deepLink = new URLSearchParams(location.search).get("activity");
  if (deepLink && assignments.some((a) => a.id === deepLink)) {
    openAssignment(assignments.find((a) => a.id === deepLink));
    history.replaceState(null, "", `${location.pathname}?id=${ctx.course.id}${location.hash}`);
  }
}
