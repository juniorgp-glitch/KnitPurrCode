/** Layer 1 (pages): landing page. The content is static HTML; this wires the interactive parts. */
import { icon } from "../components/icons.js";
import { getCurrentUser } from "../services/auth.service.js";
import { getWindowsRelease } from "../services/download.service.js";
import { html, qs, qsa, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";

async function setupDownload() {
  const button = qs("[data-download]");
  const status = qs("[data-download-status]");
  if (!button) return;

  const release = await getWindowsRelease();
  if (release.available) {
    const link = document.createElement("a");
    link.className = button.className;
    link.href = release.url;
    link.setAttribute("download", "KnitPurrCode.exe");
    render(link, html`${icon("download")} Descargar KnitPurrCode.exe`);
    button.replaceWith(link);
    status.textContent = release.version ? `Versión ${release.version} disponible` : "Disponible";
  } else {
    status.textContent = "Próximamente";
  }
}

function setupAuthAwareCtas() {
  const user = getCurrentUser();
  if (!user) return;
  // Signed-in visitors go straight to their classrooms instead of the sign-up form
  qsa("[data-cta='register']").forEach((a) => {
    a.href = "/classrooms.html";
    const label = qs("[data-cta-label]", a);
    if (label) label.textContent = "Ir a mis aulas";
  });
}

export function initHomePage() {
  qsa("[data-action='tutorial']").forEach((btn) =>
    btn.addEventListener("click", () => emit(EVENTS.tutorialStart, { page: "home" })),
  );
  qsa("[data-action='chat']").forEach((btn) => btn.addEventListener("click", () => emit(EVENTS.chatOpen)));
  setupAuthAwareCtas();
  setupDownload();
}
