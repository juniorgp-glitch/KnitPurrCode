/** Layer 2: top bar of the learning environment (dashboard, profile, settings), as in the design PDF. */
import { ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { getCurrentUser } from "../services/auth.service.js";
import { html, qs, render } from "../utils/dom.js";
import { LanguageSelect } from "./language-select.js";
import { Logo, ThemeToggle, TutorialButton, wireShellControls } from "./navbar.js";
import { mountOnlineGlobal } from "./online-global.js";
import { mountUserMenu } from "./user-menu.js";

const LINKS = [
  { page: "classrooms", href: ROUTES.classrooms, key: "app.nav.dashboard" },
  { page: "profile", href: ROUTES.profile, key: "nav.profile" },
  { page: "settings", href: ROUTES.settings, key: "nav.settings" },
  { page: "shop", href: ROUTES.shop, key: "nav.shop" },
];

export function mountAppTopbar(container) {
  const page = document.body.dataset.page;
  // Admin / technician accounts only need the administration panel, not virtual classrooms
  const isAdmin = getCurrentUser()?.role === "admin";
  const links = isAdmin ? [{ page: "admin", href: ROUTES.admin, key: "nav.admin" }, ...LINKS.slice(1).filter((l) => l.page !== "shop")] : LINKS;
  render(
    container,
    html`<header class="navbar navbar--app">
      <nav class="container navbar__inner" aria-label="${t("nav.main")}">
        <a class="navbar__brand" href="${ROUTES.home}" data-tour="brand" aria-label="${t("nav.home")}">${Logo()}</a>
        <ul class="navbar__links navbar__links--app">
          ${links.map((l) => html`<li><a href="${l.href}" ${l.page === page ? html`aria-current="page"` : ""}>${t(l.key)}</a></li>`)}
        </ul>
        <div class="navbar__actions">
          ${getCurrentUser()?.role === "teacher" ? html`<div class="ws-header__online navbar__online" aria-live="polite"></div>` : ""}
          ${TutorialButton()}
          ${LanguageSelect()}
          ${ThemeToggle()}
          <div class="navbar__account"></div>
        </div>
      </nav>
    </header>`,
  );
  mountUserMenu(qs(".navbar__account", container));
  const onlineEl = qs(".navbar__online", container);
  if (onlineEl) mountOnlineGlobal(onlineEl);
  wireShellControls(container);
  const header = qs(".navbar", container);
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}
