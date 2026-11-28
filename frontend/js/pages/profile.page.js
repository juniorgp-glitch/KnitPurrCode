/** Layer 1 (pages): user profile with editable name and bio. */
import { bindValidation, setAlert, withBusy } from "../components/form.js";
import { icon } from "../components/icons.js";
import { toast } from "../components/toast.js";
import { Avatar } from "../components/ui.js";
import { ROUTES } from "../config/constants.js";
import { getCurrentUser, requireAuth, ROLE_LABELS, updateProfile } from "../services/auth.service.js";
import { CENTER_TYPE_LABEL, getCenter } from "../services/center.service.js";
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
          <p>${ROLE_LABELS[user.role]} · ${center?.name ?? "Sin centro"}</p>
        </div>
      </div>
      <a class="btn btn--outline" href="${ROUTES.classrooms}">${icon("classroom")} Mis aulas</a>
    </div>`,
  );

  render(
    qs("#app-content"),
    html`<div class="container layout-2">
      <section class="card" aria-labelledby="edit-title">
        <h2 id="edit-title" class="h3">Editar perfil</h2>
        <form class="form" id="profile-form" novalidate>
          <div class="form-alert form-alert--error" id="profile-alert" role="alert"></div>
          <div class="field">
            <label class="field__label" for="profile-name-input">Nombre y apellidos</label>
            <input class="field__input" id="profile-name-input" name="name" autocomplete="name" value="${user.name}" required>
            <span class="field__error" aria-live="polite"></span>
          </div>
          <div class="field">
            <label class="field__label" for="profile-bio">Sobre mí <span class="field__hint">(opcional, máx. 160 caracteres)</span></label>
            <textarea class="field__input" id="profile-bio" name="bio" rows="3" maxlength="160">${user.bio ?? ""}</textarea>
            <span class="field__hint" id="bio-count"></span>
            <span class="field__error" aria-live="polite"></span>
          </div>
          <div class="field">
            <span class="field__label">Foto de perfil</span>
            <div style="display:flex;align-items:center;gap:var(--space-3)">${Avatar(user, { size: "md" })}<span class="field__hint">Por ahora todos los perfiles usan la silueta de gato de KnitPurrCode.</span></div>
          </div>
          <div class="btn-row"><button type="submit" class="btn btn--primary">Guardar cambios</button></div>
        </form>
      </section>

      <aside class="card side-card">
        <h3>Datos de la cuenta</h3>
        <dl class="definition">
          <dt>Correo</dt><dd>${user.email}</dd>
          <dt>Tipo de usuario</dt><dd>${ROLE_LABELS[user.role]}</dd>
          <dt>Centro</dt><dd>${center?.name ?? "—"}</dd>
          <dt>Tipo de centro</dt><dd>${center ? CENTER_TYPE_LABEL[center.type] : "—"}</dd>
          <dt>Código del centro</dt><dd><code>${center?.code ?? "—"}</code></dd>
          <dt>Miembro desde</dt><dd>${formatDate(user.joinedAt, { long: true })}</dd>
        </dl>
        <p class="field__hint" style="margin-top:var(--space-4)">El correo, el tipo de usuario y el centro solo los puede cambiar tu centro educativo.</p>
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
    bio: (v) => (v.length > 160 ? "Máximo 160 caracteres." : ""),
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setAlert(qs("#profile-alert"), "");
    if (!validation.validateAll()) return;
    const { name, bio: bioValue } = validation.values();
    await withBusy(qs("button[type='submit']", form), "Guardando…", async () => {
      try {
        const updated = await updateProfile({ name, bio: bioValue });
        qs("#profile-name").textContent = updated.name;
        toast("Perfil actualizado");
      } catch (error) {
        setAlert(qs("#profile-alert"), error.message);
      }
    });
  });
}
