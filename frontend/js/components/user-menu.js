/** Layer 2: account area — "Sign in" button or the avatar menu (classrooms, profile, settings, sign out). */
import { ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { getCurrentUser, logout, onAuthChange, roleLabel } from "../services/auth.service.js";
import { fromHtml, html, qs, qsa } from "../utils/dom.js";
import { icon } from "./icons.js";
import { PawCoin } from "./paw-coin.js";
import { openIncidentModal } from "./incident-modal.js";
import { Avatar } from "./ui.js";
import { UserName } from "./user-name.js";
import { navigateWithLoader } from "./yarn-loader.js";

function AccountArea(user, { compact }) {
  if (!user) {
    return html`<a class="btn btn--primary navbar__login" href="${ROUTES.login}" data-tour="account" aria-label="${t("nav.login")}">
      ${icon("login")}<span>${t("nav.login")}</span>
    </a>`;
  }
  return html`
    <div class="user-menu" data-tour="account">
      <button type="button" class="user-menu__trigger ${compact ? "user-menu__trigger--compact" : ""}" aria-haspopup="menu" aria-expanded="false" aria-label="${t("nav.accountMenu")}">
        ${Avatar(user)}
        <span class="user-menu__name">${UserName(user.name.split(" ")[0], user.displayBadge)}</span>
        ${icon("chevronDown")}
      </button>
      <div class="dropdown" role="menu" hidden>
        <div class="dropdown__header">
          ${Avatar(user, { size: "md" })}
          <div><strong>${UserName(user.name, user.displayBadge)}</strong><span>${roleLabel(user.role)} · ${user.email}</span></div>
        </div>
        ${user.role === "admin"
          ? html`<a class="dropdown__item" role="menuitem" href="${ROUTES.admin}">${icon("shield")} ${t("nav.admin")}</a>`
          : html`<a class="dropdown__item" role="menuitem" href="${ROUTES.classrooms}">${icon("classroom")} ${t("nav.classrooms")}</a>`}
        <a class="dropdown__item" role="menuitem" href="${ROUTES.profile}">${icon("user")} ${t("nav.profile")}</a>
        ${user.role === "admin" ? "" : html`<a class="dropdown__item" role="menuitem" href="${ROUTES.shop}">${PawCoin()} ${t("nav.shop")}</a>`}
        ${user.role === "admin" ? "" : html`<button type="button" class="dropdown__item dropdown__item--emergency" role="menuitem" data-incident>${icon("alert")} ${t("nav.reportIncident")}</button>`}
        <a class="dropdown__item" role="menuitem" href="${ROUTES.settings}">${icon("settings")} ${t("nav.settings")}</a>
        <div class="dropdown__divider" role="separator"></div>
        <button type="button" class="dropdown__item dropdown__item--danger" role="menuitem" data-logout>${icon("logout")} ${t("nav.logout")}</button>
      </div>
    </div>`;
}

function wire(root) {
  const trigger = qs(".user-menu__trigger", root);
  const menu = qs(".dropdown", root);
  if (!trigger || !menu) return;

  const items = () => qsa("[role='menuitem']", menu);
  const setOpen = (open, focusFirst = false) => {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open && focusFirst) items()[0]?.focus();
  };

  trigger.addEventListener("click", () => setOpen(menu.hidden));
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true, true);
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

  qs("[data-incident]", menu)?.addEventListener("click", () => {
    setOpen(false);
    openIncidentModal();
  });

  qs("[data-logout]", menu).addEventListener("click", () => {
    setOpen(false);
    logout();
    navigateWithLoader(ROUTES.home, t("nav.loggingOut"));
  });
}

/** Mounts the account area into `container` and keeps it in sync with the session. */
export function mountUserMenu(container, { compact = false } = {}) {
  const renderAccount = (user) => {
    container.replaceChildren(fromHtml(AccountArea(user, { compact })));
    wire(container);
  };
  renderAccount(getCurrentUser());
  onAuthChange(renderAccount);
}
