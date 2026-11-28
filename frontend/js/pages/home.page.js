/** Layer 1 (pages): landing page. Static HTML (translated via data-i18n); this wires the interactive parts. */
import { icon } from "../components/icons.js";
import { mountReviews } from "../components/reviews.js";
import { t } from "../i18n/index.js";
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
    render(link, html`${icon("download")} ${t("home.download.button")}`);
    button.replaceWith(link);
    status.textContent = release.version ? t("home.download.version", { version: release.version }) : t("home.download.available");
  } else {
    status.textContent = t("home.download.soon");
  }
}

function setupAuthAwareCtas() {
  if (!getCurrentUser()) return;
  qsa("[data-cta='register']").forEach((a) => {
    a.href = "/classrooms.html";
    const label = qs("[data-cta-label]", a);
    if (label) label.textContent = t("home.goToClassrooms");
  });
}

export function initHomePage() {
  qsa("[data-action='tutorial']").forEach((btn) => btn.addEventListener("click", () => emit(EVENTS.tutorialStart, { page: "home" })));
  qsa("[data-action='chat']").forEach((btn) => btn.addEventListener("click", () => emit(EVENTS.chatOpen)));
  setupAuthAwareCtas();
  setupDownload();
  const reviews = qs("[data-reviews]");
  if (reviews) mountReviews(reviews);
}
