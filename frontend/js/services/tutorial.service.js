/**
 * Layer 3: guided-tour content per page (texts live in the locale files under "tour").
 * A step without `target` (or whose target is not visible, e.g. on mobile) is centred.
 */
import { STORAGE_KEYS } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { local } from "../utils/storage.js";

const STEPS = {
  home: [
    { id: "welcome" },
    { id: "brand", target: "[data-tour='brand']", placement: "bottom" },
    { id: "blocks", target: "#inicio .hero__visual", placement: "left", mood: "thinking" },
    { id: "paths", target: "#caminos", placement: "top" },
    { id: "teachers", target: "#profesores", placement: "top" },
    { id: "moods", target: "#michicode", placement: "top" },
    { id: "download", target: "#descarga", placement: "top" },
    { id: "language", target: "[data-tour='language']", placement: "bottom" },
    { id: "theme", target: "[data-tour='theme']", placement: "bottom" },
    { id: "account", target: "[data-tour='account']", placement: "bottom" },
    { id: "yarn", target: "[data-tour='yarn']", placement: "top" },
    { id: "chatbot", target: "[data-tour='chatbot']", placement: "top" },
  ],
  classrooms: [
    { id: "dashWelcome" },
    { id: "deadlines", target: "[data-tour='deadlines']", placement: "bottom" },
    { id: "classes", target: "[data-tour='classes']", placement: "top" },
    { id: "calendar", target: "[data-tour='calendar']", placement: "top" },
    { id: "profile", target: "[data-tour='account']", placement: "bottom" },
    { id: "chatbot", target: "[data-tour='chatbot']", placement: "top" },
  ],
  classroom: [
    { id: "wsWelcome" },
    { id: "sidebar", target: "[data-tour='sidebar-toggle']", placement: "right" },
    { id: "section", target: "[data-tour='section']", placement: "bottom" },
    { id: "tutor", target: "[data-tour='tutor-toggle']", placement: "left", mood: "thinking" },
    { id: "wsProfile", target: "[data-tour='account']", placement: "bottom" },
  ],
  login: [
    { id: "loginWelcome" },
    { id: "loginForm", target: "#login-form", placement: "right" },
    { id: "loginDemo", target: "#demo-accounts", placement: "left" },
    { id: "loginLive", target: "[data-tour='live-pair']", placement: "left", mood: "thinking" },
  ],
  register: [
    { id: "regWelcome" },
    { id: "regRole", target: "#role-student", placement: "bottom" },
    { id: "regEmail", target: "#reg-email", placement: "bottom" },
    { id: "regCenter", target: "#reg-center", placement: "bottom" },
    { id: "regCode", target: "#centers-table", placement: "left", mood: "thinking" },
  ],
  profile: [
    { id: "profWelcome" },
    { id: "profEdit", target: "#app-content .card", placement: "right" },
    { id: "profEmergency", target: "[data-emergency]", placement: "bottom", mood: "angry" },
  ],
  settings: [
    { id: "setWelcome" },
    { id: "setLanguage", target: "#lang-title", placement: "bottom" },
    { id: "setTheme", target: "#theme-title", placement: "bottom" },
    { id: "setMichi", target: "#michi-title", placement: "bottom", mood: "thinking" },
    { id: "setAchievements", target: "#achievements", placement: "top" },
  ],
  solve: [
    { id: "solveWelcome" },
    { id: "solveBrief", target: "#solve-brief", placement: "right" },
    { id: "solvePalette", target: ".kbe__palette", placement: "right" },
    { id: "solveCanvas", target: ".kbe__canvas", placement: "left" },
    { id: "solveViews", target: ".kbe__views", placement: "bottom" },
    { id: "solveRun", target: "[data-run]", placement: "top" },
    { id: "solveSubmit", target: "[data-submit]", placement: "top" },
    { id: "solveHistory", target: "[data-tab='history']", placement: "bottom" },
    { id: "solveMichi", target: "[data-toggle='tutor']", placement: "bottom", mood: "thinking" },
  ],
  admin: [
    { id: "adminWelcome" },
    { id: "adminStats", target: ".admin-stats", placement: "bottom" },
    { id: "adminFilters", target: ".admin-filters", placement: "bottom" },
    { id: "adminTable", target: ".admin-list", placement: "top" },
  ],
};

/** Extra step explaining the classroom section that is open right now. */
const SECTION_STEPS = ["projects", "summary", "content", "practice", "achievements", "exam", "assignments", "forum", "students", "live", "history"];

export function getSteps(page) {
  let steps = STEPS[page] ?? STEPS.home;
  if (page === "classroom") {
    const section = location.hash.slice(1) || "projects";
    if (SECTION_STEPS.includes(section)) steps = [...steps.slice(0, 3), { id: `sec_${section}`, target: "#ws-content", placement: "left" }, ...steps.slice(3)];
  }
  return steps.map((step) => ({
    ...step,
    title: t(`tour.${step.id}.title`),
    text: t(`tour.${step.id}.text`),
  }));
}

export const hasTutorial = (page) => page in STEPS;
export const markSeen = () => local.set(STORAGE_KEYS.tutorialSeen, true);
export const wasSeen = () => local.get(STORAGE_KEYS.tutorialSeen, false);
