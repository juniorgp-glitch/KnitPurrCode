/** Layer 1 (pages): preferences (theme, assistant, motion) and demo data management. */
import { icon } from "../components/icons.js";
import { openModal } from "../components/modal.js";
import { toast } from "../components/toast.js";
import { ROUTES } from "../config/constants.js";
import { logout, requireAuth } from "../services/auth.service.js";
import { getSettings, resetDemoData, updateSettings } from "../services/settings.service.js";
import { getPreference, setPreference } from "../services/theme.service.js";
import { html, qs, qsa, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";

const THEMES = [
  { id: "light", label: "Claro", icon: "sun" },
  { id: "dark", label: "Oscuro", icon: "moon" },
  { id: "system", label: "Automático", icon: "monitor" },
];

const TOGGLES = [
  { id: "chatbotGreeting", title: "Aviso de MichiCode", text: "Muestra un punto en el chat cuando hay un saludo nuevo." },
  { id: "animations", title: "Animaciones", text: "Transiciones y efectos al moverte por la web." },
  { id: "activityReminders", title: "Recordatorios de entrega", text: "Destaca las actividades que vencen pronto (se guardará en tu cuenta cuando conectemos el servidor)." },
];

export function initSettingsPage() {
  if (!requireAuth()) return;
  const settings = getSettings();

  render(
    qs("#app-header"),
    html`<div class="container app-header__inner"><div><h1>Configuración</h1><p>Personaliza KnitPurrCode en este dispositivo.</p></div></div>`,
  );

  render(
    qs("#app-content"),
    html`<div class="container" style="max-width:48rem">
      <section class="card settings-section" aria-labelledby="theme-title">
        <h2 id="theme-title" class="h3">Apariencia</h2>
        <p class="muted small">Elige el tema. «Automático» sigue la configuración de tu dispositivo.</p>
        <div class="theme-options" role="group" aria-label="Tema">
          ${THEMES.map((t) => html`<button type="button" class="theme-option" data-theme-option="${t.id}" aria-pressed="${String(getPreference() === t.id)}">${icon(t.icon)}${t.label}</button>`)}
        </div>
      </section>

      <section class="card settings-section" aria-labelledby="prefs-title">
        <h2 id="prefs-title" class="h3">Preferencias</h2>
        ${TOGGLES.map((t) => html`<label class="switch">
          <span class="switch__text"><strong>${t.title}</strong><span>${t.text}</span></span>
          <input type="checkbox" role="switch" data-setting="${t.id}" ${settings[t.id] ? "checked" : ""}>
        </label>`)}
      </section>

      <section class="card settings-section" aria-labelledby="help-title">
        <h2 id="help-title" class="h3">Ayuda</h2>
        <p class="muted small">Vuelve a ver el recorrido guiado por la plataforma.</p>
        <button type="button" class="btn btn--outline" data-restart-tutorial>${icon("play")} Ver el tutorial otra vez</button>
      </section>

      <section class="card settings-section" aria-labelledby="data-title">
        <h2 id="data-title" class="h3">Datos de demostración</h2>
        <p class="muted small">Mientras no hay servidor conectado, las cuentas creadas y el progreso se guardan solo en este navegador. Puedes restaurar los datos originales.</p>
        <div class="btn-row">
          <button type="button" class="btn btn--danger" data-reset>${icon("refresh")} Restaurar datos de demostración</button>
          <button type="button" class="btn btn--ghost" data-logout>${icon("logout")} Cerrar sesión</button>
        </div>
      </section>
    </div>`,
  );

  qsa("[data-theme-option]").forEach((button) =>
    button.addEventListener("click", () => {
      setPreference(button.dataset.themeOption);
      qsa("[data-theme-option]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      toast(`Tema: ${button.textContent.trim()}`);
    }),
  );

  qsa("[data-setting]").forEach((input) =>
    input.addEventListener("change", () => {
      updateSettings({ [input.dataset.setting]: input.checked });
      toast("Preferencia guardada");
    }),
  );

  qs("[data-restart-tutorial]").addEventListener("click", () => emit(EVENTS.tutorialStart, { page: "home" }));

  qs("[data-logout]").addEventListener("click", () => {
    logout();
    location.assign(ROUTES.home);
  });

  qs("[data-reset]").addEventListener("click", () => {
    openModal({
      title: "¿Restaurar los datos de demostración?",
      content: html`<p>Se borrarán las cuentas creadas en este navegador y el progreso guardado. Tendrás que volver a iniciar sesión.</p>
        <div class="btn-row"><button type="button" class="btn btn--danger" data-confirm>Sí, restaurar</button><button type="button" class="btn btn--outline" data-close autofocus>Cancelar</button></div>`,
      onOpen(dialog) {
        qs("[data-confirm]", dialog).addEventListener("click", () => {
          resetDemoData();
          location.assign(`${ROUTES.login}`);
        });
      },
    });
  });
}
