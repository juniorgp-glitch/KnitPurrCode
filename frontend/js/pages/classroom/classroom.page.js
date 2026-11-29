/**
 * Layer 1 (pages): classroom workspace (design PDF, page 3).
 * Sidebar (sections) | main (active section) | MichiCode programming tutor.
 * The active section lives in the URL hash (#projects, #forum…) so back/forward work.
 */
import { icon } from "../../components/icons.js";
import { LanguageSelect } from "../../components/language-select.js";
import { ThemeToggle, TutorialButton, wireShellControls } from "../../components/navbar.js";
import { mountUserMenu } from "../../components/user-menu.js";
import { mountCodeTutor } from "../../components/workspace/code-tutor.js";
import { mountOnlineBadge } from "../../components/workspace/online-badge.js";
import { createWorkspaceLayout } from "../../components/workspace/layout.js";
import { Sidebar, sectionsFor } from "../../components/workspace/sidebar.js";
import { MASCOT, ROUTES } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { errorMessage, getCurrentUser, requireAuth } from "../../services/auth.service.js";
import { getClassroom } from "../../services/classroom.service.js";
import { html, qs, render } from "../../utils/dom.js";
import { renderAchievements } from "./sections/achievements.js";
import { renderAssignments } from "./sections/assignments.js";
import { renderContent } from "./sections/content.js";
import { renderExam } from "./sections/exam.js";
import { renderForum } from "./sections/forum.js";
import { renderHistory } from "./sections/history.js";
import { renderLive, stopLive } from "./sections/live.js";
import { renderPractice } from "./sections/practice.js";
import { renderProjects } from "./sections/projects.js";
import { loadingState } from "./sections/shared.js";
import { renderStudents } from "./sections/students.js";
import { renderSummary } from "./sections/summary.js";

const RENDERERS = {
  projects: renderProjects,
  summary: renderSummary,
  content: renderContent,
  practice: renderPractice,
  achievements: renderAchievements,
  exam: renderExam,
  assignments: renderAssignments,
  forum: renderForum,
  students: renderStudents,
  live: renderLive,
  history: renderHistory,
};

function NotFound(message) {
  return html`<div class="ws-error container">
    <img src="${MASCOT.sad}" alt="" width="200" height="230">
    <h1>${t("ws.unavailable")}</h1>
    <p>${message}</p>
    <a class="btn btn--primary" href="${ROUTES.classrooms}">${icon("arrowLeft")} ${t("ws.back")}</a>
  </div>`;
}

export async function initClassroomPage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const isTeacher = user.role === "teacher";
  const courseId = new URLSearchParams(location.search).get("id");
  const root = qs("#workspace");

  let classroom;
  try {
    if (!courseId) throw Object.assign(new Error(), { code: "classroom_not_found" });
    classroom = await getClassroom(courseId, user);
  } catch (error) {
    render(root, NotFound(errorMessage(error)));
    root.classList.add("workspace--error");
    return;
  }

  const { course } = classroom;
  const sections = sectionsFor(isTeacher).map((s) => s.id);
  document.title = `${course.name} · KnitPurrCode`;

  render(
    root,
    html`
    <aside class="ws-sidebar" id="ws-sidebar" aria-label="${t("ws.sections")}"></aside>
    <main class="ws-main" id="main" data-yarn-track>
      <header class="ws-header">
        <button type="button" class="btn btn--ghost btn--icon ws-header__menu" data-ws-toggle="sidebar" aria-controls="ws-sidebar" aria-label="${t("ws.toggleSidebar")}">${icon("menu")}</button>
        <div class="ws-header__title">
          <span class="ws-header__eyebrow">${course.name}</span>
          <strong data-section-title></strong>
        </div>
        <div class="ws-header__actions">
          ${isTeacher ? html`<div class="ws-header__online" aria-live="polite"></div>` : ""}
          ${TutorialButton()}
          ${LanguageSelect({ id: "ws-lang" })}
          ${ThemeToggle()}
          <button type="button" class="btn btn--ghost btn--icon ws-header__tutor" data-ws-toggle="tutor" aria-controls="ws-tutor" aria-label="${t("tutor.open")}">${icon("chat")}</button>
          <div class="ws-header__account"></div>
        </div>
      </header>
      <div class="ws-content" id="ws-content" tabindex="-1"></div>
    </main>
    <aside class="ws-tutor" id="ws-tutor" aria-label="${t("tutor.title")}"></aside>
    <div class="ws-backdrop" hidden></div>`,
  );

  const sidebarEl = qs("#ws-sidebar", root);
  const content = qs("#ws-content", root);
  const sectionTitle = qs("[data-section-title]", root);
  const layout = createWorkspaceLayout(root);
  mountUserMenu(qs(".ws-header__account", root), { compact: true });
  wireShellControls(qs(".ws-header", root));

  const tutor = mountCodeTutor(qs("#ws-tutor", root), { course, isTeacher, onOpenRequest: () => layout.open("tutor") });
  layout.onChange((state) => {
    if (state.tutor) setTimeout(() => tutor.focusInput(), 330);
  });

  const ctx = {
    user,
    isTeacher,
    course,
    get classroom() {
      return classroom;
    },
    askTutor: (context) => tutor.focusWith(context),
    openLive(studentId) {
      pendingLive = studentId;
      navigate("live");
    },
    openHistory(studentId, exerciseId) {
      pendingHistory = { student: studentId, exercise: exerciseId };
      navigate("history");
    },
    consumeLiveStudent() {
      const value = pendingLive;
      pendingLive = null;
      return value;
    },
    consumeHistoryTarget() {
      const value = pendingHistory;
      pendingHistory = null;
      return value;
    },
    async refresh() {
      classroom = await getClassroom(course.id, user);
    },
  };

  // Teacher: red "Online" button with the students working in the editor right now
  if (isTeacher) mountOnlineBadge(qs(".ws-header__online", root), { course, onOpen: (id) => ctx.openLive(id) });

  let current = null;
  // ?student=<id> (from the red "Online" button): open that student's screen in the live section
  let pendingLive = isTeacher ? new URLSearchParams(location.search).get("student") : null;
  let pendingHistory = null;
  function navigate(id) {
    if (location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
    show(id).then(() => content.focus({ preventScroll: true }));
  }
  async function show(sectionId) {
    stopLive();
    const id = sections.includes(sectionId) ? sectionId : "projects";
    if (id !== current) {
      // Fresh data for sections that depend on progress
      if (current && ["summary", "assignments", "students"].includes(id)) await ctx.refresh();
      current = id;
    }
    render(sidebarEl, Sidebar({ course, isTeacher, active: id }));
    if (layout.isMobile()) layout.close("sidebar");
    else layout.sync();
    sectionTitle.textContent = t(`ws.nav.${id}`);
    content.onclick = null;
    content.onchange = null;
    render(content, loadingState());
    try {
      await RENDERERS[id](content, ctx);
    } catch (error) {
      console.error(error);
      render(content, html`<p class="form-alert form-alert--error is-visible">${t("errors.generic")}</p>`);
    }
  }

  // Sidebar links change the hash; keyboard focus moves to the new content for screen readers
  sidebarEl.addEventListener("click", (event) => {
    const link = event.target.closest("[data-section-link]");
    if (link) {
      event.preventDefault();
      if (location.hash !== `#${link.dataset.sectionLink}`) history.pushState(null, "", `#${link.dataset.sectionLink}`);
      show(link.dataset.sectionLink).then(() => content.focus({ preventScroll: true }));
      window.scrollTo({ top: 0 });
    }
  });
  window.addEventListener("popstate", () => show(location.hash.slice(1)));
  content.addEventListener("click", (event) => {
    // In-content links to other sections (e.g. "See assignments")
    const link = event.target.closest("a[href^='#']");
    if (link && !link.dataset.liveStudent && !link.dataset.historyStudent && sections.includes(link.getAttribute("href").slice(1))) {
      event.preventDefault();
      history.pushState(null, "", link.getAttribute("href"));
      show(link.getAttribute("href").slice(1));
    }
  }, true);

  await show(location.hash.slice(1) || "projects");
}
