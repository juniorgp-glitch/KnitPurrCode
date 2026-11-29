/**
 * Frontend entrypoint: translates static markup, mounts the shell for the page type and
 * runs the page controller from <body data-page="..." data-shell="site|app|workspace">.
 *
 * Shells:
 *   site       public pages — navbar, footer, MichiCode FAQ assistant, yarn ball
 *   app        learning dashboard / profile / settings — app top bar, FAQ assistant, yarn ball
 *   workspace  classroom — own sidebar/header, programming tutor (no FAQ assistant), yarn ball in main column
 *
 * Layers (each one only imports from the layers below it):
 *   1. pages/       page controllers
 *   2. components/  reusable UI (navbar, chatbot, tutorial, workspace, calendar…)
 *   3. services/    business logic and state
 *   4. api/         data access (demo data until the backend is wired)
 *   (+ config/, i18n/ and utils/ as shared support modules)
 */
import { mountAppTopbar } from "./components/app-topbar.js";
import { mountChatbot } from "./components/chatbot.js";
import { mountFooter } from "./components/footer.js";
import { mountNavbar } from "./components/navbar.js";
import { startTutorial } from "./components/tutorial.js";
import { mountYarnBall } from "./components/yarn-ball.js";
import { hideLoadingScreenWhenReady, showLoadingScreen } from "./components/yarn-loader.js";
import { t, translateDom } from "./i18n/index.js";
import { initClassroomPage } from "./pages/classroom/classroom.page.js";
import { initClassroomsPage } from "./pages/classrooms.page.js";
import { initHomePage } from "./pages/home.page.js";
import { initLoginPage } from "./pages/login.page.js";
import { initProfilePage } from "./pages/profile.page.js";
import { initRegisterPage } from "./pages/register.page.js";
import { initSettingsPage } from "./pages/settings.page.js";
import { initShopPage } from "./pages/shop.page.js";
import { initTutorialPage } from "./pages/tutorial.page.js";
import { initSolvePage } from "./pages/solve.page.js";
import { toast } from "./components/toast.js";
import { initAdminPage } from "./pages/admin.page.js";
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
  solve: initSolvePage,
  admin: initAdminPage,
  shop: initShopPage,
  tutorial: initTutorialPage,
};

// Newly unlocked achievements (any API response can report them): celebrate with a toast
window.addEventListener("kpc:unlocked", (event) => {
  event.detail.forEach((key, i) => {
    setTimeout(() => toast(`🐾 ${t("shop.unlocked", { name: t(`shop.ach.${key}.name`) })}`, { duration: 5000 }), i * 900);
  });
});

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

function mountShell(shell) {
  const navbar = document.getElementById("app-navbar");
  const footer = document.getElementById("app-footer");
  if (shell === "site") {
    if (navbar) mountNavbar(navbar);
    if (footer) mountFooter(footer);
    mountChatbot();
  } else if (shell === "app") {
    if (navbar) mountAppTopbar(navbar);
    mountChatbot();
  }
  // The solution editor needs every pixel: no FAQ assistant and no rolling yarn ball there
  if (shell !== "solve") mountYarnBall();
}

function boot() {
  initTheme();
  applySettings();
  translateDom();

  const shell = document.body.dataset.shell ?? "site";
  mountShell(shell);
  on(EVENTS.tutorialStart, ({ page }) => startTutorial(page));

  const pageName = document.body.dataset.page;
  // Pages that load data show the yarn loading screen until they are ready
  const loads = shell !== "site" && pageName !== "settings";
  if (loads) showLoadingScreen(t("common.loadingScreen"), { instant: true });
  Promise.resolve(pages[pageName]?.())
    .catch((error) => console.error(error))
    .finally(() => loads && hideLoadingScreenWhenReady(400));
  initReveal();

  const params = new URLSearchParams(location.search);
  if (params.get("tutorial") === "1") {
    history.replaceState(null, "", location.pathname + location.hash);
    setTimeout(() => startTutorial(pageName), 400);
  }
}

boot();
