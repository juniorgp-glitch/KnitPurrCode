/** Layer 2: site footer (includes the existing live system status badges). */
import { LOGO, ROUTES } from "../config/constants.js";
import { getServicesStatus } from "../services/system.service.js";
import { html, qs, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";
import { icon } from "./icons.js";
import { StatusBadge } from "./status-badge.js";

export function mountFooter(container) {
  const year = new Date().getFullYear();
  render(
    container,
    html`
    <footer class="footer">
      <div class="container">
        <div class="footer__grid">
          <div class="footer__brand">
            <img class="logo logo--on-light" src="${LOGO.onLight}" alt="KnitPurrCode" width="720" height="336" loading="lazy">
            <img class="logo logo--on-dark" src="${LOGO.onDark}" alt="" width="720" height="338" loading="lazy">
            <p>Aprender a programar con bloques, en clase y con el profesor al lado. Tejemos código, punto a punto.</p>
          </div>
          <div>
            <h3>Plataforma</h3>
            <ul>
              <li><a href="/#funciones">Funciones</a></li>
              <li><a href="/#alumnos">Para alumnos</a></li>
              <li><a href="/#profesores">Para profesores</a></li>
              <li><a href="/#descarga">Descargar</a></li>
            </ul>
          </div>
          <div>
            <h3>Cuenta</h3>
            <ul>
              <li><a href="${ROUTES.login}">Iniciar sesión</a></li>
              <li><a href="${ROUTES.register}">Crear cuenta</a></li>
              <li><a href="${ROUTES.classrooms}">Aulas virtuales</a></li>
              <li><a href="${ROUTES.settings}">Configuración</a></li>
            </ul>
          </div>
          <div>
            <h3>Ayuda</h3>
            <ul>
              <li><button type="button" class="footer__link-button" data-action="tutorial">Tutorial guiado</button></li>
              <li><button type="button" class="footer__link-button" data-action="chat">Preguntar a MichiCode</button></li>
              <li><a href="https://github.com/juniorgp-glitch/KnitPurrCode" target="_blank" rel="noopener noreferrer">Código en GitHub</a></li>
            </ul>
          </div>
        </div>
        <div class="footer__bottom">
          <span>© ${year} KnitPurrCode · Proyecto educativo creado en HackEPS 2026</span>
          <div class="footer__status" aria-live="polite" aria-label="Estado del sistema">
            <span class="badge badge--plain">${icon("refresh")} Comprobando estado…</span>
          </div>
        </div>
      </div>
    </footer>`,
  );

  qs("[data-action='tutorial']", container).addEventListener("click", () =>
    emit(EVENTS.tutorialStart, { page: document.body.dataset.page }),
  );
  qs("[data-action='chat']", container).addEventListener("click", () => emit(EVENTS.chatOpen));

  const status = qs(".footer__status", container);
  getServicesStatus()
    .then((services) => status.replaceChildren(...services.map(StatusBadge)))
    .catch(() => {
      status.replaceChildren();
      status.append(StatusBadge({ name: "API", ok: false }));
    });
}
