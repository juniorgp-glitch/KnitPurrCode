/** Layer 2: sticky navbar with logo, section links, tutorial, theme toggle and account area. */
import { LOGO, ROUTES } from "../config/constants.js";
import { getCurrentUser, logout, onAuthChange, ROLE_LABELS } from "../services/auth.service.js";
import { toggleTheme } from "../services/theme.service.js";
import { fromHtml, html, qs, qsa, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";
import { icon } from "./icons.js";
import { toast } from "./toast.js";
import { Avatar } from "./ui.js";

const LINKS = [
  { href: "/#plataforma", label: "Plataforma" },
  { href: "/#funciones", label: "Funciones" },
  { href: "/#profesores", label: "Para profesores" },
  { href: "/#michicode", label: "MichiCode" },
  { href: "/#descarga", label: "Descargar" },
];

const PRIVATE_PAGES = ["classrooms", "classroom", "profile", "settings"];

function AccountArea(user) {
  if (!user) {
    return html`<a class="btn btn--primary navbar__login" href="${ROUTES.login}" data-tour="account" aria-label="Iniciar sesión">
      ${icon("login")}<span>Iniciar sesión</span>
    </a>`;
  }
  return html`
    <div class="user-menu" data-tour="account">
      <button type="button" class="user-menu__trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="user-menu-list">
        ${Avatar(user)}
        <span class="user-menu__name">${user.name.split(" ")[0]}</span>
        ${icon("chevronDown")}
      </button>
      <div class="dropdown" id="user-menu-list" role="menu" hidden>
        <div class="dropdown__header">
          ${Avatar(user, { size: "md" })}
          <div><strong>${user.name}</strong><span>${ROLE_LABELS[user.role] ?? ""} · ${user.email}</span></div>
        </div>
        <a class="dropdown__item" role="menuitem" href="${ROUTES.classrooms}">${icon("classroom")} Aulas virtuales</a>
        <a class="dropdown__item" role="menuitem" href="${ROUTES.profile}">${icon("user")} Mi perfil</a>
        <a class="dropdown__item" role="menuitem" href="${ROUTES.settings}">${icon("settings")} Configuración</a>
        <div class="dropdown__divider" role="separator"></div>
        <button type="button" class="dropdown__item dropdown__item--danger" role="menuitem" data-logout>${icon("logout")} Cerrar sesión</button>
      </div>
    </div>`;
}

function wireUserMenu(root) {
  const trigger = qs(".user-menu__trigger", root);
  const menu = qs(".dropdown", root);
  if (!trigger || !menu) return;

  const items = () => qsa("[role='menuitem']", menu);
  const setOpen = (open, { focusFirst = false } = {}) => {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open && focusFirst) items()[0]?.focus();
  };

  trigger.addEventListener("click", () => setOpen(menu.hidden));
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true, { focusFirst: true });
    }
  });

  menu.addEventListener("keydown", (event) => {
    const list = items();
    const index = list.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      list[(index + 1) % list.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      list[(index - 1 + list.length) % list.length].focus();
    } else if (event.key === "Escape") {
      setOpen(false);
      trigger.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (!root.contains(event.target)) setOpen(false);
  });

  qs("[data-logout]", menu).addEventListener("click", () => {
    logout();
    toast("Has cerrado sesión. ¡Hasta pronto!");
    if (PRIVATE_PAGES.includes(document.body.dataset.page)) {
      setTimeout(() => location.assign(ROUTES.home), 600);
    }
  });
}

export function mountNavbar(container) {
  const page = document.body.dataset.page;

  render(
    container,
    html`
    <header class="navbar">
      <nav class="container navbar__inner" aria-label="Principal">
        <a class="navbar__brand" href="${ROUTES.home}" data-tour="brand" aria-label="KnitPurrCode, ir al inicio">
          <img class="logo logo--on-light" src="${LOGO.onLight}" alt="KnitPurrCode" width="720" height="336">
          <img class="logo logo--on-dark" src="${LOGO.onDark}" alt="" width="720" height="338">
        </a>
        <ul class="navbar__links" id="navbar-links">
          ${LINKS.map((l) => html`<li><a href="${l.href}">${l.label}</a></li>`)}
        </ul>
        <div class="navbar__actions">
          <button type="button" class="btn btn--outline navbar__tutorial" data-tour="tutorial" data-action="tutorial" aria-label="Iniciar tutorial guiado">
            ${icon("play")}<span>Tutorial</span>
          </button>
          <button type="button" class="btn btn--ghost btn--icon theme-toggle" data-tour="theme" aria-label="Cambiar entre modo claro y oscuro">
            ${icon("moon", { className: "icon-moon" })}${icon("sun", { className: "icon-sun" })}
          </button>
          <div class="navbar__account"></div>
          <button type="button" class="btn btn--ghost btn--icon navbar__toggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="navbar-links">
            ${icon("menu")}
          </button>
        </div>
      </nav>
    </header>`,
  );

  const header = qs(".navbar", container);
  const links = qs(".navbar__links", container);
  const menuToggle = qs(".navbar__toggle", container);
  const account = qs(".navbar__account", container);

  const renderAccount = (user) => {
    account.replaceChildren(fromHtml(AccountArea(user)));
    wireUserMenu(account);
  };
  renderAccount(getCurrentUser());
  onAuthChange(renderAccount);

  qs("[data-action='tutorial']", container).addEventListener("click", () => emit(EVENTS.tutorialStart, { page }));
  qs(".theme-toggle", container).addEventListener("click", toggleTheme);

  menuToggle.addEventListener("click", () => {
    const open = !links.classList.contains("is-open");
    links.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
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

  // Highlight the section currently in view (landing page only)
  if (page === "home" && "IntersectionObserver" in window) {
    const map = new Map(qsa("a", links).map((a) => [a.getAttribute("href").replace("/", ""), a]));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const link = map.get(`#${entry.target.id}`);
          if (!link) return;
          if (entry.isIntersecting) {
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
