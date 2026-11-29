/** Layer 1 (pages): preferences (language, theme, assistant, yarn ball, motion) and demo data. */
import { icon } from "../components/icons.js";
import { navigateWithLoader } from "../components/yarn-loader.js";
import { LanguageSelect, wireLanguageSelects } from "../components/language-select.js";
import { openModal } from "../components/modal.js";
import { toast } from "../components/toast.js";
import { ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { UserName } from "../components/user-name.js";
import { errorMessage, getCurrentUser, logout, refreshUser, requireAuth, updateProfile } from "../services/auth.service.js";
import { myProgress } from "../services/learning.service.js";
import { getSettings, resetDemoData, updateSettings } from "../services/settings.service.js";
import { getPreference, setPreference } from "../services/theme.service.js";
import { html, qs, qsa, render } from "../utils/dom.js";
import { emit, EVENTS } from "../utils/events.js";

const THEMES = [
  { id: "light", icon: "sun" },
  { id: "dark", icon: "moon" },
  { id: "system", icon: "monitor" },
];

const TOGGLES = ["chatbotGreeting", "yarnBall", "animations", "activityReminders"];

export function initSettingsPage() {
  if (!requireAuth()) return;
  const settings = getSettings();

  render(
    qs("#app-header"),
    html`<div class="container app-header__inner"><div><h1>${t("settings.title")}</h1><p>${t("settings.subtitle")}</p></div></div>`,
  );

  render(
    qs("#app-content"),
    html`<div class="container settings">
      <section class="card settings-section" aria-labelledby="lang-title">
        <h2 id="lang-title" class="h3">${t("settings.language")}</h2>
        <p class="muted small">${t("settings.languageText")}</p>
        ${LanguageSelect({ id: "settings-lang", compact: false })}
      </section>

      <section class="card settings-section" aria-labelledby="theme-title">
        <h2 id="theme-title" class="h3">${t("settings.appearance")}</h2>
        <p class="muted small">${t("settings.appearanceText")}</p>
        <div class="theme-options" role="group" aria-label="${t("settings.appearance")}">
          ${THEMES.map((th) => html`<button type="button" class="theme-option" data-theme-option="${th.id}" aria-pressed="${String(getPreference() === th.id)}">${icon(th.icon)}${t(`settings.themes.${th.id}`)}</button>`)}
        </div>
      </section>

      <section class="card settings-section" aria-labelledby="prefs-title">
        <h2 id="prefs-title" class="h3">${t("settings.preferences")}</h2>
        ${TOGGLES.map((id) => html`<label class="switch">
          <span class="switch__text"><strong>${t(`settings.toggles.${id}.title`)}</strong><span>${t(`settings.toggles.${id}.text`)}</span></span>
          <input type="checkbox" role="switch" data-setting="${id}" ${settings[id] ? "checked" : ""}>
        </label>`)}
      </section>

      <section class="card settings-section" aria-labelledby="michi-title">
        <h2 id="michi-title" class="h3">${t("settings.michiTitle")}</h2>
        <p class="muted small">${t("settings.michiText")}</p>
        <label class="switch">
          <span class="switch__text"><strong>${t("michi.contextual")}</strong><span>${t("michi.contextualText")}</span></span>
          <input type="checkbox" role="switch" data-michi-pref ${(getCurrentUser().prefs?.tutorContext ?? true) ? "checked" : ""}>
        </label>
      </section>

      ${getCurrentUser().role === "student" ? html`<section class="card settings-section" aria-labelledby="ach-title" id="achievements">
        <h2 id="ach-title" class="h3">${t("achievements.title")}</h2>
        <p class="muted small">${t("achievements.text")}</p>
        <div class="achievements" data-achievements><div class="section-loading"><span class="spinner"></span>${t("common.loading")}</div></div>
      </section>` : ""}

      <section class="card settings-section" aria-labelledby="help-title">
        <h2 id="help-title" class="h3">${t("settings.help")}</h2>
        <p class="muted small">${t("settings.helpText")}</p>
        <button type="button" class="btn btn--outline" data-restart-tutorial>${icon("play")} ${t("settings.tutorialAgain")}</button>
      </section>

      <section class="card settings-section" aria-labelledby="data-title">
        <h2 id="data-title" class="h3">${t("settings.demoData")}</h2>
        <p class="muted small">${t("settings.demoDataText")}</p>
        <div class="btn-row">
          <button type="button" class="btn btn--danger" data-reset>${icon("refresh")} ${t("settings.reset")}</button>
          <button type="button" class="btn btn--ghost" data-settings-logout>${icon("logout")} ${t("nav.logout")}</button>
        </div>
      </section>
    </div>`,
  );

  wireLanguageSelects(qs("#app-content"));

  qsa("[data-theme-option]").forEach((button) =>
    button.addEventListener("click", () => {
      setPreference(button.dataset.themeOption);
      qsa("[data-theme-option]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      toast(t("settings.themeSaved", { theme: button.textContent.trim() }));
    }),
  );

  qsa("[data-setting]").forEach((input) =>
    input.addEventListener("change", () => {
      updateSettings({ [input.dataset.setting]: input.checked });
      toast(t("settings.saved"));
    }),
  );

  qs("[data-michi-pref]").addEventListener("change", async (event) => {
    try {
      await updateProfile({ prefs: { tutorContext: event.target.checked } });
      toast(t("settings.saved"));
    } catch (error) {
      toast(errorMessage(error));
      event.target.checked = !event.target.checked;
    }
  });

  const achEl = qs("[data-achievements]");
  if (achEl) renderAchievements(achEl);

  qs("[data-restart-tutorial]").addEventListener("click", () => emit(EVENTS.tutorialStart, { page: "home" }));
  qs("[data-settings-logout]").addEventListener("click", () => {
    logout();
    navigateWithLoader(ROUTES.home, t("nav.loggingOut"));
  });

  qs("[data-reset]").addEventListener("click", () => {
    openModal({
      title: t("settings.resetTitle"),
      content: html`<p>${t("settings.resetText")}</p>
        <div class="btn-row"><button type="button" class="btn btn--danger" data-confirm>${t("settings.resetConfirm")}</button><button type="button" class="btn btn--outline" data-close autofocus>${t("common.cancel")}</button></div>`,
      onOpen(dialog) {
        qs("[data-confirm]", dialog).addEventListener("click", () => {
          resetDemoData();
          location.assign(ROUTES.login);
        });
      },
    });
  });
}

async function renderAchievements(el) {
  let progress;
  try {
    await refreshUser();
    progress = await myProgress();
  } catch (error) {
    render(el, html`<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
    return;
  }
  const user = getCurrentUser();
  const unlocked = new Set(progress.achievements);
  const both = unlocked.has("hacker") && unlocked.has("flawless");
  const options = [
    { id: "none", enabled: true },
    { id: "hacker", enabled: unlocked.has("hacker") },
    { id: "flawless", enabled: unlocked.has("flawless") },
    { id: "alternate", enabled: both },
  ];
  const card = (key, info) => {
    const done = unlocked.has(key);
    const pct = info.total ? Math.round((info.done / info.total) * 100) : 0;
    return html`<div class="achievement achievement--${key} ${done ? "is-done" : ""}">
      <div class="achievement__icon" aria-hidden="true">${key === "hacker" ? "⌨" : "✦"}</div>
      <div class="achievement__body">
        <strong>${t(`achievements.badge.${key}`)}</strong>
        <p class="small muted">${t(`achievements.how.${key}`)}</p>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${t(`achievements.badge.${key}`)}"><span style="width:${pct}%"></span></div>
        <p class="small">${done ? t("achievements.unlockedLabel") : key === "flawless" && info.broken ? t("achievements.flawlessBroken") : t("achievements.progress", { done: info.done, total: info.total })}</p>
      </div>
    </div>`;
  };
  render(
    el,
    html`<div class="achievement-grid">${card("hacker", progress.hacker)}${card("flawless", progress.flawless)}</div>
    <fieldset class="badge-picker">
      <legend class="label">${t("achievements.show")}</legend>
      ${options.map((o) => html`<label class="badge-option ${o.enabled ? "" : "is-locked"}">
        <input type="radio" name="badge" value="${o.id}" ${user.displayBadge === o.id ? "checked" : ""} ${o.enabled ? "" : "disabled"}>
        <span>${t(`achievements.choice.${o.id}`)}</span>
        <span class="badge-option__preview">${UserName(user.name.split(" ")[0], o.id)}</span>
        ${o.enabled ? "" : html`<span class="small muted">${t("achievements.locked")}</span>`}
      </label>`)}
    </fieldset>`,
  );
  el.addEventListener("change", async (event) => {
    if (event.target.name !== "badge") return;
    try {
      await updateProfile({ displayBadge: event.target.value });
      toast(t("achievements.saved"));
    } catch (error) {
      toast(errorMessage(error));
    }
  });
}