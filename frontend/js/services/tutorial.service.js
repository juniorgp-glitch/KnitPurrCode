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
};

export function getSteps(page) {
  return (STEPS[page] ?? STEPS.home).map((step) => ({
    ...step,
    title: t(`tour.${step.id}.title`),
    text: t(`tour.${step.id}.text`),
  }));
}

export const hasTutorial = (page) => page in STEPS;
export const markSeen = () => local.set(STORAGE_KEYS.tutorialSeen, true);
export const wasSeen = () => local.get(STORAGE_KEYS.tutorialSeen, false);
