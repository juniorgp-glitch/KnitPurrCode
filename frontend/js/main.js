/**
 * Frontend entrypoint: mounts the shared shell (navbar, footer, chatbot, tutorial) and
 * picks the page controller from <body data-page="...">.
 *
 * Layers (each one only imports from the layers below it):
 *   1. pages/       page controllers: wire a screen together
 *   2. components/  reusable UI pieces (navbar, chatbot, tutorial, modal…)
 *   3. services/    business logic and state, framework-agnostic
 *   4. api/         data access: backend HTTP calls (demo data until the backend is wired)
 *   (+ config/ and utils/ as shared support modules)
 */
import { mountChatbot } from "./components/chatbot.js";
import { mountFooter } from "./components/footer.js";
import { mountNavbar } from "./components/navbar.js";
import { startTutorial } from "./components/tutorial.js";
import { initClassroomPage } from "./pages/classroom.page.js";
import { initClassroomsPage } from "./pages/classrooms.page.js";
import { initHomePage } from "./pages/home.page.js";
import { initLoginPage } from "./pages/login.page.js";
import { initProfilePage } from "./pages/profile.page.js";
import { initRegisterPage } from "./pages/register.page.js";
import { initSettingsPage } from "./pages/settings.page.js";
import { applySettings } from "./services/settings.service.js";
import { initTheme } from "./services/theme.service.js";
import { EVENTS, on } from "./utils/events.js";

const pages = {
  home: initHomePage,
  login: initLoginPage,
  register: initRegisterPage,
  classrooms: initClassroomsPage,
  classroom: initClassroomPage,
  profile: initProfilePage,
  settings: initSettingsPage,
};

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  );
  items.forEach((el) => observer.observe(el));
}

function boot() {
  initTheme();
  applySettings();

  const navbar = document.getElementById("app-navbar");
  const footer = document.getElementById("app-footer");
  if (navbar) mountNavbar(navbar);
  if (footer) mountFooter(footer);
  mountChatbot();

  on(EVENTS.tutorialStart, ({ page }) => startTutorial(page));

  const pageName = document.body.dataset.page;
  pages[pageName]?.();
  initReveal();

  // /?tutorial=1 starts the tour (used when the tutorial is launched from another page)
  const params = new URLSearchParams(location.search);
  if (params.get("tutorial") === "1") {
    history.replaceState(null, "", location.pathname + location.hash);
    setTimeout(() => startTutorial(pageName), 300);
  }
}

boot();
