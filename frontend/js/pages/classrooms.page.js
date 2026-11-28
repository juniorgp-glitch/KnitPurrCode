/** Layer 1 (pages): virtual classrooms dashboard (student and teacher views). */
import { icon } from "../components/icons.js";
import { Avatar, Badge, ProgressBar } from "../components/ui.js";
import { MASCOT, ROUTES } from "../config/constants.js";
import { getCurrentUser, requireAuth } from "../services/auth.service.js";
import { getCenter } from "../services/center.service.js";
import { DIFFICULTY, getDashboard, STATUS } from "../services/classroom.service.js";
import { html, qs, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";
import { firstName, formatDate, normalize, pluralize, relativeDays } from "../utils/text.js";

function Stat(iconName, value, label, tone = "") {
  return html`<div class="card stat"><span class="card__icon ${tone}">${icon(iconName)}</span><div><strong>${value}</strong><span>${label}</span></div></div>`;
}

function CourseCard(course, role) {
  const href = `${ROUTES.classroom}?id=${encodeURIComponent(course.id)}`;
  return html`
    <article class="card card--hover card--link course-card" data-search="${normalize(`${course.name} ${course.concept} ${course.teacher?.name ?? ""}`)}">
      <div class="course-card__cover" style="--cover:${course.cover}"><span class="course-card__concept">${course.concept}</span></div>
      <div class="course-card__body">
        <h3><a class="card__link" href="${href}">${course.name}</a></h3>
        <div class="course-card__teacher">${Avatar(course.teacher)} ${course.teacher?.name ?? ""}</div>
        <p class="muted small">${course.description}</p>
        <div>
          <div class="progress-label"><span>${role === "teacher" ? "Progreso de la clase" : "Tu progreso"}</span><span>${course.progress}%</span></div>
          ${ProgressBar(course.progress)}
        </div>
        <div class="course-card__footer">
          <span>${role === "teacher" ? pluralize(course.studentCount, "alumno") : `${course.completedCount}/${course.activityCount} actividades`}</span>
          ${role === "teacher" && course.stuckCount
            ? Badge(`${course.stuckCount} atascado${course.stuckCount === 1 ? "" : "s"}`, "warn")
            : html`<span>${icon("clock")}</span><span>${course.schedule.split("·")[0].trim()}</span>`}
        </div>
      </div>
    </article>`;
}

function UpcomingList(items) {
  if (!items.length) {
    return html`<div class="empty"><img src="${MASCOT.face.normal}" alt="" width="128" height="128"><p>¡Lo tienes todo al día! MichiCode está orgulloso.</p></div>`;
  }
  return html`<ul class="activity-list">${items.slice(0, 5).map((a) => {
    const status = STATUS[a.status];
    const overdue = a.dueInDays < 0;
    return html`<li class="card activity">
      <span class="card__icon ${a.status === "stuck" ? "" : "card__icon--green"}">${icon(a.status === "stuck" ? "lightbulb" : "blocks")}</span>
      <div>
        <h3>${a.title}</h3>
        <p>${a.course?.name ?? ""}</p>
        <div class="activity__meta">
          ${Badge(status.label, status.tone)}
          ${Badge(DIFFICULTY[a.difficulty], "plain")}
          <span class="badge badge--plain ${overdue ? "badge--danger" : ""}">${icon("calendar")} ${overdue ? "Vencida" : "Entrega"} ${relativeDays(a.dueAt)} · ${formatDate(a.dueAt)}</span>
        </div>
      </div>
      <a class="btn btn--outline btn--sm" href="${ROUTES.classroom}?id=${encodeURIComponent(a.courseId)}&activity=${encodeURIComponent(a.id)}">Abrir</a>
    </li>`;
  })}</ul>`;
}

function TeacherAttention(courses) {
  const flagged = courses.filter((c) => c.stuckCount > 0).sort((a, b) => b.stuckCount - a.stuckCount);
  if (!flagged.length) return html`<p class="muted">Nadie está atascado ahora mismo.</p>`;
  return html`<ul class="people">${flagged.map(
    (c) => html`<li><span class="card__icon" style="margin:0;width:2rem;height:2rem">${icon("alert")}</span>
      <div><a href="${ROUTES.classroom}?id=${encodeURIComponent(c.id)}">${c.name}</a><small>${pluralize(c.stuckCount, "alumno atascado", "alumnos atascados")}</small></div></li>`,
  )}</ul>`;
}

export async function initClassroomsPage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const header = qs("#app-header");
  const body = qs("#app-content");
  const isTeacher = user.role === "teacher";

  const center = await getCenter(user.centerId);
  render(
    header,
    html`<div class="container app-header__inner">
      <div>
        <h1>Hola, ${firstName(user.name)} 👋</h1>
        <p>${isTeacher ? "Este es el resumen de tus clases." : "Estas son tus aulas virtuales."} ${center ? html`· ${center.name}` : ""}</p>
      </div>
      <div class="demo-notice">${icon("info")} Datos de demostración. Se conectarán al servidor más adelante.</div>
    </div>`,
  );

  render(body, html`<div class="container"><p class="muted">Cargando tus aulas…</p></div>`);
  const { courses, upcoming, stats } = await getDashboard(user);

  render(
    body,
    html`<div class="container">
      <div class="stats" data-tour="stats">
        ${isTeacher
          ? [
              Stat("classroom", stats.courses, "Aulas"),
              Stat("users", stats.students, "Alumnos", "card__icon--green"),
              Stat("blocks", stats.activities, "Actividades"),
              Stat("alert", stats.stuck, "Alumnos atascados"),
            ]
          : [
              Stat("classroom", stats.courses, "Cursos"),
              Stat("checkCircle", stats.completed, "Actividades completadas", "card__icon--green"),
              Stat("clock", stats.pending, "Pendientes"),
              Stat("chart", `${stats.progress}%`, "Progreso total", "card__icon--green"),
            ]}
      </div>

      <div class="layout-2">
        <section aria-labelledby="courses-title">
          <div class="toolbar">
            <h2 id="courses-title">${isTeacher ? "Tus aulas" : "Tus cursos"}</h2>
            <label class="search">
              <span class="sr-only">Buscar curso</span>
              ${icon("search")}
              <input class="field__input" type="search" id="course-search" placeholder="Buscar por curso, concepto o profesor">
            </label>
          </div>
          <div class="grid grid--2" id="course-grid" data-tour="courses">
            ${courses.length
              ? courses.map((c) => CourseCard(c, user.role))
              : html`<div class="card empty"><img src="${MASCOT.face.sad}" alt="" width="128" height="128"><p>Todavía no estás en ningún aula.${isTeacher ? "" : " Pide a tu profesor/a que te añada."}</p></div>`}
          </div>
          <p class="muted" id="no-results" hidden>No hay cursos que coincidan con la búsqueda.</p>
        </section>

        <aside>
          <div class="card side-card">
            <h3>${isTeacher ? "Necesitan atención" : "Próximas actividades"}</h3>
            ${isTeacher ? TeacherAttention(courses) : UpcomingList(upcoming)}
          </div>
          <div class="card side-card">
            <h3>¿Dudas?</h3>
            <p class="muted small">MichiCode responde preguntas frecuentes sobre las aulas, las actividades y tu cuenta.</p>
            <button type="button" class="btn btn--outline btn--sm" data-open-chat>Preguntar a MichiCode</button>
          </div>
        </aside>
      </div>
    </div>`,
  );

  const search = qs("#course-search");
  const grid = qs("#course-grid");
  search.addEventListener("input", () => {
    const term = normalize(search.value);
    let visible = 0;
    grid.querySelectorAll(".course-card").forEach((card) => {
      const match = !term || card.dataset.search.includes(term);
      card.hidden = !match;
      if (match) visible++;
    });
    qs("#no-results").hidden = visible > 0 || !courses.length;
  });

  qs("[data-open-chat]").addEventListener("click", () => emit(EVENTS.chatOpen));
}
