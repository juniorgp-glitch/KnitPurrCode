/** Layer 2: site footer (includes the live system status badges). */
import { MASCOT, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { getServicesStatus } from "../services/system.service.js";
import { html, qs, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";
import { icon } from "./icons.js";
import { Logo } from "./navbar.js";
import { StatusBadge } from "./status-badge.js";

/** The people who made KnitPurrCode. */
const TEAM = [
  { name: "Alba De Vicente Companys", photo: "/assets/img/team/alba.webp" },
  { name: "John Jairo Gutierrez Posada", photo: "/assets/img/team/john.webp" },
];

export function mountFooter(container) {
  const year = new Date().getFullYear();
  render(
    container,
    html`
    <footer class="footer">
      <img class="footer__peek" src="${MASCOT.face.normal}" alt="" width="120" height="120" loading="lazy">
      <div class="container">
        <div class="footer__grid">
          <div class="footer__brand">
            ${Logo()}
            <p>${t("footer.tagline")}</p>
          </div>
          <div>
            <h3>${t("footer.platform")}</h3>
            <ul>
              <li><a href="/#funciones">${t("nav.features")}</a></li>
              <li><a href="/#alumnos">${t("footer.forStudents")}</a></li>
              <li><a href="/#profesores">${t("nav.teachers")}</a></li>
              <li><a href="/#descarga">${t("nav.download")}</a></li>
            </ul>
          </div>
          <div>
            <h3>${t("footer.account")}</h3>
            <ul>
              <li><a href="${ROUTES.login}">${t("nav.login")}</a></li>
              <li><a href="${ROUTES.register}">${t("nav.register")}</a></li>
              <li><a href="${ROUTES.classrooms}">${t("nav.classrooms")}</a></li>
              <li><a href="${ROUTES.settings}">${t("nav.settings")}</a></li>
            </ul>
          </div>
          <div>
            <h3>${t("footer.help")}</h3>
            <ul>
              <li><button type="button" class="footer__link-button" data-action="tutorial">${t("footer.tutorial")}</button></li>
              <li><button type="button" class="footer__link-button" data-action="chat">${t("footer.askMichi")}</button></li>
              <li><a href="https://github.com/juniorgp-glitch/KnitPurrCode" target="_blank" rel="noopener noreferrer">${t("footer.github")}</a></li>
            </ul>
          </div>
        </div>
        <section class="footer__team" aria-labelledby="footer-team-title">
          <h3 id="footer-team-title">${t("footer.team")}</h3>
          <ul class="footer__people">
            ${TEAM.map((p) => html`<li class="footer__person">
              <img src="${p.photo}" alt="${p.name}" width="64" height="64" loading="lazy">
              <div><strong>${p.name}</strong><span>${t("footer.degree")}</span><span>${t("footer.university")}</span></div>
            </li>`)}
          </ul>
        </section>
        <div class="footer__bottom">
          <span>© ${year} KnitPurrCode · ${t("footer.made")}</span>
          <div class="footer__status" aria-live="polite" aria-label="${t("footer.status")}">
            <span class="badge badge--plain">${icon("refresh")} ${t("footer.checking")}</span>
          </div>
        </div>
      </div>
    </footer>`,
  );

  qs("[data-action='tutorial']", container).addEventListener("click", () => emit(EVENTS.tutorialStart, { page: document.body.dataset.page }));
  qs("[data-action='chat']", container).addEventListener("click", () => emit(EVENTS.chatOpen));

  const status = qs(".footer__status", container);
  getServicesStatus()
    .then((services) => status.replaceChildren(...services.map(StatusBadge)))
    .catch(() => status.replaceChildren(StatusBadge({ name: "API", ok: false })));
}
