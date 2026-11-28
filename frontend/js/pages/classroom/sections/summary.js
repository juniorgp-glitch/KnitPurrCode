/** Classroom section: Course summary (description, progress, next deadlines; teacher class reading). */
import { icon } from "../../../components/icons.js";
import { Avatar, ProgressBar } from "../../../components/ui.js";
import { MASCOT } from "../../../config/constants.js";
import { t } from "../../../i18n/index.js";
import { html, render } from "../../../utils/dom.js";
import { weekdayNames } from "../../../utils/text.js";
import { DueBadge, SectionHeader, StatusBadge } from "./shared.js";

function ClassSignal(assignments) {
  const worst = [...assignments].sort((a, b) => b.stuck - a.stuck)[0];
  if (!worst?.stuck) return html`<p class="muted">${t("summary.noStuck")}</p>`;
  return html`<div class="insight">
    <img src="${MASCOT.face.thinking}" alt="" width="44" height="44">
    <div><strong>${t("summary.stuckIn", { count: worst.stuck, title: worst.title })}</strong>
    <p class="small">${t("summary.stuckHint", { concept: worst.concept })}</p></div>
  </div>`;
}

export function renderSummary(el, ctx) {
  const { course, isTeacher, classroom } = ctx;
  const { teacher, students, assignments, progress } = classroom;
  const days = weekdayNames("long");
  const schedule = course.schedule.days.map((d) => days[d - 1]).join(", ");
  const next = assignments.filter((a) => a.dueInDays >= 0 && (isTeacher || a.status !== "completed")).slice(0, 3);

  render(
    el,
    html`${SectionHeader({ id: "summary", title: t("ws.nav.summary"), subtitle: course.concept })}
    <div class="summary-hero card cover--${course.color}">
      <div>
        <h3>${course.name}</h3>
        <p>${course.description}</p>
        <div class="summary-hero__meta">
          <span>${icon("calendar")} ${schedule} · ${course.schedule.time}</span>
          <span>${icon("users")} ${t("common.studentsCount", { count: students.length })}</span>
        </div>
      </div>
      <img src="${MASCOT.normal}" alt="" width="150" height="170">
    </div>

    <div class="grid grid--3 summary-stats">
      <div class="card">
        <h3>${isTeacher ? t("summary.classProgress") : t("summary.yourProgress")}</h3>
        <div class="progress-label"><span>${t("common.completed")}</span><span>${progress}%</span></div>
        ${ProgressBar(progress)}
      </div>
      <div class="card">
        <h3>${t("summary.teacher")}</h3>
        <div class="people"><div class="who">${Avatar(teacher)}<div>${teacher.name}<small>${teacher.email}</small></div></div></div>
      </div>
      <div class="card">
        <h3>${t("summary.assignments")}</h3>
        <p class="stat-number">${assignments.length}</p>
        <a href="#assignments" class="card__link">${t("summary.seeAssignments")} ${icon("arrowRight")}</a>
      </div>
    </div>

    ${isTeacher ? html`<section class="card summary-block"><h3>${t("summary.reading")}</h3>${ClassSignal(assignments)}</section>` : ""}

    <section class="card summary-block">
      <h3>${t("summary.next")}</h3>
      ${next.length
        ? html`<ul class="deadline-list">${next.map((a) => html`<li class="deadline-row">
            <span class="dot dot--${course.color}" aria-hidden="true"></span>
            <div><strong>${a.title}</strong><span class="muted small">${a.concept}</span></div>
            ${DueBadge(a)}
            ${isTeacher ? html`<span class="badge badge--ok">${t("assignments.submittedCount", { done: a.completed, total: a.total })}</span>` : StatusBadge(a.status)}
          </li>`)}</ul>`
        : html`<p class="muted">${t("summary.nothingNext")}</p>`}
    </section>`,
  );
}
