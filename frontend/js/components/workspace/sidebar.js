/** Layer 2: classroom sidebar (logo, class, section navigation). Collapsed = icon rail. */
import { LOGO, MASCOT, ROUTES } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { html } from "../../utils/dom.js";
import { icon } from "../icons.js";

/** Section definitions, in the order of the design PDF (projects first, as its main view). */
export const SECTIONS = [
  { id: "projects", icon: "folder" },
  { id: "summary", icon: "summary" },
  { id: "content", icon: "book" },
  { id: "practice", icon: "dumbbell" },
  { id: "achievements", icon: "trophy" },
  { id: "exam", icon: "exam" },
  { id: "assignments", icon: "clipboard" },
  { id: "forum", icon: "forum" },
  { id: "students", icon: "users", teacherOnly: true },
  { id: "live", icon: "live", teacherOnly: true },
  { id: "history", icon: "history", teacherOnly: true },
];

export function sectionsFor(isTeacher) {
  return SECTIONS.filter((s) => !s.teacherOnly || isTeacher);
}

export function Sidebar({ course, isTeacher, active }) {
  return html`
    <div class="ws-sidebar__top">
      <button type="button" class="btn btn--ghost btn--icon ws-sidebar__toggle" data-ws-toggle="sidebar" data-tour="sidebar-toggle" aria-controls="ws-sidebar" aria-expanded="false" aria-label="${t("ws.toggleSidebar")}" title="${t("ws.toggleSidebar")}">
        ${icon("sidebar")}
      </button>
      <a class="ws-sidebar__brand" href="${ROUTES.home}" aria-label="${t("nav.home")}">
        <img class="logo logo--on-light ws-sidebar__logo" src="${LOGO.onLight}" alt="KnitPurrCode" width="720" height="336">
        <img class="logo logo--on-dark ws-sidebar__logo" src="${LOGO.onDark}" alt="" width="720" height="338">
        <img class="ws-sidebar__mini" src="${MASCOT.face.normal}" alt="" width="40" height="40">
      </a>
    </div>

    <div class="ws-sidebar__class" title="${course.name}">
      <span class="ws-sidebar__class-chip cover--${course.color}" aria-hidden="true">${course.name.charAt(0)}</span>
      <div class="ws-sidebar__class-text">
        <span class="ws-sidebar__eyebrow">${t("ws.class")}</span>
        <strong>${course.name}</strong>
      </div>
    </div>

    <nav class="ws-nav" aria-label="${t("ws.sections")}">
      <ul>
        ${sectionsFor(isTeacher).map((s) => html`<li>
          <a href="#${s.id}" class="ws-nav__item" data-section-link="${s.id}" ${s.id === active ? html`aria-current="page"` : ""} title="${t(`ws.nav.${s.id}`)}">
            ${icon(s.icon)}<span class="ws-nav__label">${t(`ws.nav.${s.id}`)}</span>
          </a>
        </li>`)}
      </ul>
    </nav>

    <div class="ws-sidebar__bottom">
      <a class="ws-nav__item" href="${ROUTES.classrooms}" title="${t("ws.back")}">${icon("arrowLeft")}<span class="ws-nav__label">${t("ws.back")}</span></a>
    </div>`;
}
