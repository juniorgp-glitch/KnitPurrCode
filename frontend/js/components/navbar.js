/** Layer 2: public sticky navbar — logo, section links, tutorial, language, theme and account. */
import { LOGO, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { toggleTheme } from "../services/theme.service.js";
import { html, qs, qsa, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";
import { icon } from "./icons.js";
import { LanguageSelect, wireLanguageSelects } from "./language-select.js";
import { mountUserMenu } from "./user-menu.js";

const LINKS = [
  { href: "/#plataforma", key: "nav.platform" },
  { href: "/#funciones", key: "nav.features" },
  { href: "/#profesores", key: "nav.teachers" },
  { href: "/#michicode", key: "nav.michicode" },
  { href: "/#descarga", key: "nav.download" },
];

export function Logo() {
  return html`
    <img class="logo logo--on-light" src="${LOGO.onLight}" alt="KnitPurrCode" width="720" height="336">
    <img class="logo logo--on-dark" src="${LOGO.onDark}" alt="" width="720" height="338">`;
}

export function ThemeToggle() {
  return html`<button type="button" class="btn btn--ghost btn--icon theme-toggle" data-tour="theme" data-theme-toggle aria-label="${t("nav.theme")}" title="${t("nav.theme")}">
    ${icon("moon", { className: "icon-moon" })}${icon("sun", { className: "icon-sun" })}
  </button>`;
}

export function TutorialButton() {
  return html`<button type="button" class="btn btn--outline navbar__tutorial" data-tour="tutorial" data-action="tutorial" aria-label="${t("nav.tutorialAria")}">
    ${icon("play")}<span>${t("nav.tutorial")}</span>
  </button>`;
}

/** Wires tutorial / theme / language controls rendered inside `root`. */
export function wireShellControls(root) {
  const page = document.body.dataset.page;
  qsa("[data-action='tutorial']", root).forEach((b) => b.addEventListener("click", () => emit(EVENTS.tutorialStart, { page })));
  qsa("[data-theme-toggle]", root).forEach((b) => b.addEventListener("click", toggleTheme));
  wireLanguageSelects(root);
}

export function mountNavbar(container) {
  const page = document.body.dataset.page;
  render(
    container,
    html`
    <header class="navbar">
      <nav class="container navbar__inner" aria-label="${t("nav.main")}">
        <a class="navbar__brand" href="${ROUTES.home}" data-tour="brand" aria-label="${t("nav.home")}">${Logo()}</a>
        <ul class="navbar__links" id="navbar-links">
          ${LINKS.map((l) => html`<li><a href="${l.href}">${t(l.key)}</a></li>`)}
        </ul>
        <div class="navbar__actions">
          <a class="run-test run-test--sm" href="${ROUTES.tutorial}" title="${t("tutorialRun.cta")}"><span class="run-test__dot" aria-hidden="true"></span><span class="run-test__label">RUN A TEST</span></a>
          ${TutorialButton()}
          ${LanguageSelect()}
          ${ThemeToggle()}
          <div class="navbar__account"></div>
          <button type="button" class="btn btn--ghost btn--icon navbar__toggle" aria-label="${t("nav.openMenu")}" aria-expanded="false" aria-controls="navbar-links">
            ${icon("menu")}
          </button>
        </div>
      </nav>
    </header>`,
  );

  const header = qs(".navbar", container);
  const links = qs(".navbar__links", container);
  const menuToggle = qs(".navbar__toggle", container);
  mountUserMenu(qs(".navbar__account", container));
  wireShellControls(container);

  menuToggle.addEventListener("click", () => {
    const open = !links.classList.contains("is-open");
    links.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? t("nav.closeMenu") : t("nav.openMenu"));
  });
  links.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      links.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });

  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (page === "home" && "IntersectionObserver" in window) {
    const map = new Map(qsa("a", links).map((a) => [a.getAttribute("href").replace("/", ""), a]));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const link = map.get(`#${entry.target.id}`);
          if (link && entry.isIntersecting) {
            qsa("a", links).forEach((a) => a.removeAttribute("aria-current"));
            link.setAttribute("aria-current", "page");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    map.forEach((_, id) => {
      const section = document.querySelector(id);
      if (section) observer.observe(section);
    });
  }
}
