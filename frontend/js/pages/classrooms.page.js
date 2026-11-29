/** Layer 1 (pages): learning dashboard (design PDF, page 2) — deadlines, my classes, calendar. */
import { mountCalendar } from "../components/calendar.js";
import { icon } from "../components/icons.js";
import { Avatar, Badge, ProgressBar, YarnBall } from "../components/ui.js";
import { MASCOT, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { getCurrentUser, requireAuth } from "../services/auth.service.js";
import { getCenter } from "../services/center.service.js";
import { getDashboard, statusLabel, STATUS_TONE } from "../services/classroom.service.js";
import { html, qs, render } from "../utils/dom.js";
import { firstName, formatDate, normalize, relativeDays } from "../utils/text.js";

function DeadlineRow(item, isTeacher) {
  const overdue = item.dueInDays < 0;
  const href = `${ROUTES.classroom}?id=${encodeURIComponent(item.courseId)}${isTeacher ? "" : `&activity=${encodeURIComponent(item.id)}`}#assignments`;
  return html`<li>
    <a class="deadline-row deadline-row--link" href="${href}">
      <span class="dot dot--${item.course.color}" aria-hidden="true"></span>
      <div class="deadline-row__text"><strong>${item.title}</strong><span class="muted small">${item.course.name}</span></div>
      <span class="badge badge--plain ${overdue ? "badge--danger" : item.dueInDays <= 2 ? "badge--warn" : ""}">${icon("calendar")} ${relativeDays(item.dueAt)} · ${formatDate(item.dueAt)}</span>
      ${isTeacher
        ? Badge(t("assignments.submittedCount", { done: item.submitted, total: item.total }), "ok")
        : Badge(statusLabel(item.status), STATUS_TONE[item.status])}
      ${icon("chevronRight", { className: "deadline-row__chevron" })}
    </a>
  </li>`;
}

function ClassCard(c, isTeacher) {
  return html`<article class="card card--hover card--link class-card" data-search="${normalize(`${c.name} ${c.concept} ${c.teacher?.name ?? ""}`)}">
    <div class="class-card__cover cover--${c.color}">
      ${YarnBall({ color: "white", size: 46, className: "class-card__yarn" })}
      <span class="class-card__concept">${c.concept}</span>
    </div>
    <div class="class-card__body">
      <h3><a class="card__link" href="${ROUTES.classroom}?id=${encodeURIComponent(c.id)}">${c.name}</a></h3>
      <span class="who small">${Avatar(c.teacher)} ${c.teacher?.name ?? ""}</span>
      <div>
        <div class="progress-label"><span>${isTeacher ? t("dashboard.classProgress") : t("dashboard.yourProgress")}</span><span>${c.progress}%</span></div>
        ${ProgressBar(c.progress)}
      </div>
      ${isTeacher && c.stuckCount ? Badge(t("dashboard.stuck", { count: c.stuckCount }), "warn") : ""}
    </div>
  </article>`;
}

export async function initClassroomsPage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  // Technician / admin accounts have no virtual classrooms: straight to the administration panel
  if (user.role === "admin") {
    location.replace(ROUTES.admin);
    return;
  }
  const isTeacher = user.role === "teacher";
  const header = qs("#app-header");
  const body = qs("#app-content");
  const center = await getCenter(user.centerId);

  render(
    header,
    html`<div class="container dash-hero">
      <div>
        <span class="hand">${t("dashboard.hello")}</span>
        <h1>${t("dashboard.greeting", { name: firstName(user.name) })}</h1>
        <p>${isTeacher ? t("dashboard.introTeacher") : t("dashboard.introStudent")}${center ? html` · <strong>${center.name}</strong>` : ""}</p>
        <div class="demo-notice">${icon("info")} ${t("dashboard.demo")}</div>
      </div>
      <img class="dash-hero__mascot" src="${MASCOT.normal}" alt="" width="200" height="227">
    </div>`,
  );

  render(body, html`<div class="container section-loading" role="status"><span class="spinner" aria-hidden="true"></span>${t("common.loading")}</div>`);
  const { classes, deadlines, events } = await getDashboard(user);

  render(
    body,
    html`<div class="container dash">
      <section class="dash__block" aria-labelledby="deadlines-title" data-tour="deadlines">
        <div class="dash__head"><h2 id="deadlines-title">${isTeacher ? t("dashboard.deadlinesTeacher") : t("dashboard.deadlines")}</h2>
          <span class="muted small">${t("dashboard.deadlinesCount", { count: deadlines.length })}</span></div>
        ${deadlines.length
          ? html`<ul class="deadline-list">${deadlines.slice(0, 6).map((d) => DeadlineRow(d, isTeacher))}</ul>`
          : html`<div class="empty card"><img src="${MASCOT.normal}" alt="" width="120" height="136"><p>${t("dashboard.noDeadlines")}</p></div>`}
      </section>

      <section class="dash__block" aria-labelledby="classes-title">
        <div class="dash__head"><h2 id="classes-title">${t("dashboard.classes")}</h2>
          ${classes.length > 1
            ? html`<label class="search"><span class="sr-only">${t("dashboard.search")}</span>${icon("search")}
                <input class="field__input" type="search" id="course-search" placeholder="${t("dashboard.searchPh")}"></label>`
            : html`<span class="muted small">${t("dashboard.classesCount", { count: classes.length })}</span>`}
        </div>
        <div class="class-grid" data-tour="classes">
          ${classes.length
            ? classes.map((c) => ClassCard(c, isTeacher))
            : html`<div class="empty card"><img src="${MASCOT.sad}" alt="" width="120" height="136"><p>${t("dashboard.noClasses")}</p></div>`}
        </div>
        <p class="muted" id="no-results" hidden>${t("dashboard.noResults")}</p>
      </section>

      <section class="dash__block" aria-labelledby="calendar-title">
        <div class="dash__head"><h2 id="calendar-title">${t("dashboard.calendar")}</h2></div>
        <div class="card calendar-card" data-tour="calendar" id="calendar"></div>
      </section>
    </div>`,
  );

  mountCalendar(qs("#calendar", body), events);

  const search = qs("#course-search", body);
  search?.addEventListener("input", () => {
    const term = normalize(search.value);
    let visible = 0;
    body.querySelectorAll(".class-card").forEach((card) => {
      const match = !term || card.dataset.search.includes(term);
      card.hidden = !match;
      if (match) visible++;
    });
    qs("#no-results", body).hidden = visible > 0;
  });
}
