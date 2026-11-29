/** Layer 1 (pages): user profile with editable name and bio. */
import { bindValidation, setAlert, withBusy } from "../components/form.js";
import { icon } from "../components/icons.js";
import { openIncidentModal } from "../components/incident-modal.js";
import { toast } from "../components/toast.js";
import { Avatar } from "../components/ui.js";
import { MASCOT, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, requireAuth, roleLabel, updateProfile } from "../services/auth.service.js";
import { centerTypeLabel, getCenter } from "../services/center.service.js";
import { html, qs, render } from "../utils/dom.js";
import { formatDate } from "../utils/text.js";
import { fullName } from "../utils/validation.js";

export async function initProfilePage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const center = await getCenter(user.centerId);

  render(
    qs("#app-header"),
    html`<div class="container app-header__inner">
      <div class="profile-head">
        ${Avatar(user, { size: "lg" })}
        <div>
          <h1 id="profile-name">${user.name}</h1>
          <p>${roleLabel(user.role)} · ${center?.name ?? t("profile.noCenter")}</p>
        </div>
      </div>
      <div class="btn-row">
        ${user.role === "admin"
          ? html`<a class="btn btn--outline" href="${ROUTES.admin}">${icon("shield")} ${t("nav.admin")}</a>`
          : html`<a class="btn btn--outline" href="${ROUTES.classrooms}">${icon("classroom")} ${t("nav.classrooms")}</a>`}
        ${user.role === "admin" ? "" : html`<button type="button" class="btn btn--emergency" data-emergency>${icon("alert")} ${t("nav.reportIncident")}</button>`}
      </div>
    </div>`,
  );
  qs("[data-emergency]")?.addEventListener("click", () => openIncidentModal());

  render(
    qs("#app-content"),
    html`<div class="container layout-2 layout-2--profile">
      <section class="card" aria-labelledby="edit-title">
        <h2 id="edit-title" class="h3">${t("profile.edit")}</h2>
        <form class="form" id="profile-form" novalidate>
          <div class="form-alert form-alert--error" id="profile-alert" role="alert"></div>
          <div class="field">
            <label class="field__label" for="profile-name-input">${t("profile.name")}</label>
            <input class="field__input" id="profile-name-input" name="name" autocomplete="name" value="${user.name}" required>
            <span class="field__error" aria-live="polite"></span>
          </div>
          <div class="field">
            <label class="field__label" for="profile-bio">${t("profile.bio")} <span class="field__hint">${t("profile.bioHint")}</span></label>
            <textarea class="field__input" id="profile-bio" name="bio" rows="3" maxlength="160">${user.bio ?? ""}</textarea>
            <span class="field__hint" id="bio-count"></span>
            <span class="field__error" aria-live="polite"></span>
          </div>
          <div class="field">
            <span class="field__label">${t("profile.photo")}</span>
            <div class="profile-photo">${Avatar(user, { size: "md" })}<span class="field__hint">${t("profile.photoHint")}</span></div>
          </div>
          <div class="btn-row"><button type="submit" class="btn btn--primary">${t("profile.save")}</button></div>
        </form>
      </section>

      <aside class="card side-card profile-side">
        <div class="profile-side__head">
          <h3>${t("profile.account")}</h3>
          <img class="profile-side__mascot" src="${MASCOT.thinking}" alt="" width="120" height="136" loading="lazy">
        </div>
        <dl class="definition">
          <dt>${t("profile.email")}</dt><dd>${user.email}</dd>
          <dt>${t("profile.role")}</dt><dd>${roleLabel(user.role)}</dd>
          <dt>${t("profile.center")}</dt><dd>${center?.name ?? "—"}</dd>
          <dt>${t("profile.centerType")}</dt><dd>${center ? centerTypeLabel(center.type) : "—"}</dd>
          <dt>${t("profile.centerCode")}</dt><dd><code>${center?.code ?? "—"}</code></dd>
          <dt>${t("profile.since")}</dt><dd>${formatDate(user.joinedAt, { long: true })}</dd>
        </dl>
        <p class="field__hint" style="margin-top:var(--space-4)">${t("profile.locked")}</p>
      </aside>
    </div>`,
  );

  const form = qs("#profile-form");
  const bio = form.elements.bio;
  const count = qs("#bio-count");
  const updateCount = () => (count.textContent = `${bio.value.length}/160`);
  updateCount();
  bio.addEventListener("input", updateCount);

  const validation = bindValidation(form, {
    name: fullName,
    bio: (value) => (value.length > 160 ? t("validation.maxChars", { max: 160 }) : ""),
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setAlert(qs("#profile-alert"), "");
    if (!validation.validateAll()) return;
    const { name, bio: bioValue } = validation.values();
    await withBusy(qs("button[type='submit']", form), t("common.saving"), async () => {
      try {
        const updated = await updateProfile({ name, bio: bioValue });
        qs("#profile-name").textContent = updated.name;
        toast(t("profile.saved"));
      } catch (error) {
        setAlert(qs("#profile-alert"), errorMessage(error));
      }
    });
  });
}
