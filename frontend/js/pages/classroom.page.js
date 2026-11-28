/** Layer 1 (pages): one virtual classroom (activities, people, progress). */
import { icon } from "../components/icons.js";
import { openModal } from "../components/modal.js";
import { toast } from "../components/toast.js";
import { Avatar, Badge, BlockPreview, ProgressBar } from "../components/ui.js";
import { MASCOT, ROUTES } from "../config/constants.js";
import { getCurrentUser, requireAuth } from "../services/auth.service.js";
import { DIFFICULTY, getClassroom, startActivity, STATUS } from "../services/classroom.service.js";
import { html, qs, render } from "../utils/dom.js";
import { formatDate, pluralize, relativeDays } from "../utils/text.js";

function DueBadge(activity) {
  const overdue = activity.dueInDays < 0;
  return html`<span class="badge badge--plain ${overdue ? "badge--danger" : ""}">${icon("calendar")} ${overdue ? "Vencida" : "Entrega"} ${relativeDays(activity.dueAt)} · ${formatDate(activity.dueAt)}</span>`;
}

function ActivityItem(activity, isTeacher) {
  const status = STATUS[activity.status] ?? null;
  return html`
    <li class="card activity" id="activity-${activity.id}">
      <span class="card__icon ${isTeacher ? "" : "card__icon--green"}">${icon("blocks")}</span>
      <div>
        <h3>${activity.title}</h3>
        <p>${activity.description}</p>
        <div class="activity__meta">
          ${Badge(activity.concept, "info")}
          ${Badge(DIFFICULTY[activity.difficulty], "plain")}
          ${DueBadge(activity)}
          ${isTeacher
            ? html`${Badge(`${activity.completed}/${activity.total} completada`, "ok")}${activity.stuck ? Badge(`${activity.stuck} atascado${activity.stuck === 1 ? "" : "s"}`, "warn") : ""}`
            : Badge(status.label, status.tone)}
        </div>
      </div>
      <button type="button" class="btn btn--outline btn--sm" data-activity="${activity.id}">${isTeacher ? "Ver detalle" : "Abrir"}</button>
    </li>`;
}

/** A simple, transparent signal for the teacher (computed, not AI): where is the class stuck? */
function ClassSignal(activities) {
  const worst = [...activities].sort((a, b) => b.stuck - a.stuck)[0];
  if (!worst || !worst.stuck) {
    return html`<p class="muted small">Ninguna actividad tiene alumnos atascados ahora mismo.</p>`;
  }
  return html`<div class="insight" style="margin-top:0">
    <img src="${MASCOT.face.thinking}" alt="" width="40" height="40">
    <div><strong>${pluralize(worst.stuck, "alumno atascado", "alumnos atascados")} en «${worst.title}»</strong>
    <p class="small" style="margin:0.25rem 0 0">Concepto: ${worst.concept}. Quizá valga la pena repasarlo con todo el grupo. Tú decides.</p></div>
  </div>`;
}

function StudentTable(rows) {
  return html`<div class="card table-wrap">
    <table class="table">
      <caption class="sr-only">Progreso de cada alumno</caption>
      <thead><tr><th scope="col">Alumno</th><th scope="col">Estado</th><th scope="col">Completadas</th><th scope="col">Progreso</th></tr></thead>
      <tbody>
        ${rows.map((r) => html`<tr>
          <td><span class="who">${Avatar(r)} ${r.name}</span></td>
          <td>${Badge(STATUS[r.current].label, STATUS[r.current].tone)}</td>
          <td>${r.completed}</td>
          <td>${ProgressBar(r.progress, { label: `Progreso de ${r.name}` })}</td>
        </tr>`)}
      </tbody>
    </table>
  </div>`;
}

export async function initClassroomPage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const isTeacher = user.role === "teacher";
  const params = new URLSearchParams(location.search);
  const courseId = params.get("id");
  const header = qs("#app-header");
  const body = qs("#app-content");

  let data;
  try {
    if (!courseId) throw new Error("No se ha indicado ningún aula.");
    data = await getClassroom(courseId, user);
  } catch (error) {
    render(header, html`<div class="container"><h1>Aula no disponible</h1></div>`);
    render(
      body,
      html`<div class="container"><div class="card empty">
        <img src="${MASCOT.face.sad}" alt="" width="128" height="128">
        <p>${error.message}</p>
        <a class="btn btn--primary" href="${ROUTES.classrooms}">Volver a mis aulas</a>
      </div></div>`,
    );
    return;
  }

  const { course, teacher, activities, studentRows, progress } = data;
  // Students see their classmates, not themselves
  const students = isTeacher ? data.students : data.students.filter((s) => s.id !== user.id);
  document.title = `${course.name} · KnitPurrCode`;

  render(
    header,
    html`<div class="container app-header__inner">
      <div>
        <nav class="breadcrumb" aria-label="Ruta"><a href="${ROUTES.classrooms}">Aulas virtuales</a><span aria-hidden="true">/</span><span>${course.concept}</span></nav>
        <h1>${course.name}</h1>
        <p>${course.description}</p>
      </div>
      <div class="demo-notice">${icon("clock")} ${course.schedule}</div>
    </div>`,
  );

  render(
    body,
    html`<div class="container layout-2">
      <div>
        ${isTeacher
          ? html`<section aria-labelledby="signal-title" style="margin-bottom:var(--space-6)">
              <div class="toolbar"><h2 id="signal-title">Lectura de la clase</h2></div>
              <div class="card">${ClassSignal(activities)}</div>
            </section>`
          : ""}
        <section aria-labelledby="activities-title">
          <div class="toolbar"><h2 id="activities-title">Actividades</h2><span class="muted small">${pluralize(activities.length, "actividad", "actividades")}</span></div>
          <ul class="activity-list" data-tour="activities">${activities.map((a) => ActivityItem(a, isTeacher))}</ul>
        </section>
        ${isTeacher
          ? html`<section aria-labelledby="students-title" style="margin-top:var(--space-6)">
              <div class="toolbar"><h2 id="students-title">Alumnos</h2><span class="muted small">${pluralize(students.length, "alumno")}</span></div>
              ${StudentTable(studentRows)}
            </section>`
          : ""}
      </div>

      <aside data-tour="side">
        <div class="card side-card">
          <h3>${isTeacher ? "Progreso de la clase" : "Tu progreso"}</h3>
          <div class="progress-label"><span>Completado</span><span>${progress}%</span></div>
          ${ProgressBar(progress)}
        </div>
        <div class="card side-card">
          <h3>Profesor/a</h3>
          <ul class="people"><li>${Avatar(teacher)}<div>${teacher.name}<small>${teacher.email}</small></div></li></ul>
        </div>
        <div class="card side-card">
          <h3>${isTeacher ? "Alumnos" : "Compañeros"} <span class="muted small">(${students.length})</span></h3>
          <ul class="people">${students.slice(0, 8).map((s) => html`<li>${Avatar(s)}<div>${s.name}</div></li>`)}</ul>
          ${students.length > 8 ? html`<p class="muted small" style="margin-top:var(--space-3)">y ${students.length - 8} más</p>` : ""}
        </div>
      </aside>
    </div>`,
  );

  function openActivity(activityId) {
    const activity = activities.find((a) => a.id === activityId);
    if (!activity) return;
    const status = STATUS[activity.status];
    openModal({
      title: activity.title,
      content: html`
        <div class="activity__meta">${Badge(activity.concept, "info")} ${Badge(DIFFICULTY[activity.difficulty], "plain")} ${DueBadge(activity)}</div>
        <p style="margin-top:var(--space-4)">${activity.description}</p>
        <div class="activity-detail__blocks" aria-label="Vista previa del programa de bloques">${BlockPreview(activity.blocks)}</div>
        ${isTeacher
          ? html`<p class="muted small">${activity.completed} de ${activity.total} alumnos la han completado${activity.stuck ? html` · <strong>${activity.stuck} atascados</strong>` : ""}. Los bloques con borde discontinuo son los que contienen el error que deben encontrar.</p>`
          : html`<p class="muted small">Estado: <strong>${status.label}</strong>. Lee el programa con calma: hay algo que no encaja. El editor de bloques interactivo llegará en la próxima versión.</p>`}
        <div class="btn-row" style="margin-top:var(--space-5)">
          ${!isTeacher && activity.status === "not_started" ? html`<button type="button" class="btn btn--primary" data-start autofocus>${icon("play")} Empezar actividad</button>` : ""}
          <button type="button" class="btn btn--outline" data-close>Cerrar</button>
        </div>`,
      onOpen(dialog, close) {
        qs("[data-start]", dialog)?.addEventListener("click", async (event) => {
          event.currentTarget.disabled = true;
          await startActivity(activity.id, user);
          activity.status = "in_progress";
          close();
          toast("Actividad empezada. ¡A por ello! 🧶");
          const item = qs(`#activity-${activity.id}`);
          item.outerHTML = ActivityItem(activity, false).__html;
        });
      },
    });
  }

  body.addEventListener("click", (event) => {
    const button = event.target.closest("[data-activity]");
    if (button) openActivity(button.dataset.activity);
  });

  const deepLink = params.get("activity");
  if (deepLink) {
    qs(`#activity-${CSS.escape(deepLink)}`)?.scrollIntoView({ block: "center" });
    openActivity(deepLink);
  }
}
