/** Classroom section: Projects (main view of the design PDF) — "New project" + project cards. */
import { bindValidation, withBusy } from "../../../components/form.js";
import { icon } from "../../../components/icons.js";
import { openModal } from "../../../components/modal.js";
import { toast } from "../../../components/toast.js";
import { Avatar, YarnBall } from "../../../components/ui.js";
import { ROUTES, YARN_COLORS } from "../../../config/constants.js";
import { t } from "../../../i18n/index.js";
import { createProject, deleteProject, getProjects, updateProject } from "../../../services/coursework.service.js";
import { html, qs, render } from "../../../utils/dom.js";
import { relativeDays } from "../../../utils/text.js";
import { textLength } from "../../../utils/validation.js";
import { Empty, SectionHeader } from "./shared.js";

function ProjectCard(p, user) {
  const mine = p.ownerId === user.id;
  const updated = new Date(Date.now() - p.updatedDaysAgo * 86_400_000).toISOString();
  return html`<article class="card card--hover project-card" data-project="${p.id}">
    <div class="project-card__cover cover--${p.color}">
      ${YarnBall({ color: "white", size: 54, className: "project-card__yarn" })}
      ${mine ? html`<span class="badge badge--plain project-card__mine">${t("projects.mine")}</span>` : ""}
    </div>
    <div class="project-card__body">
      <h3><button type="button" class="project-card__open" data-open-project="${p.id}">${p.title}</button></h3>
      <p class="muted small">${p.description}</p>
      <div class="project-card__meta">
        <span class="who">${Avatar(p.owner)} ${mine ? t("projects.you") : p.owner?.name ?? ""}</span>
        <span class="small muted">${t("projects.updated", { when: relativeDays(updated) })}</span>
      </div>
    </div>
  </article>`;
}

function ProjectForm(project = {}) {
  return html`<form class="form" id="project-form" novalidate>
    <div class="field">
      <label class="field__label" for="project-title">${t("projects.form.title")}</label>
      <input class="field__input" id="project-title" name="title" maxlength="60" value="${project.title ?? ""}" placeholder="${t("projects.form.titlePh")}" autofocus>
      <span class="field__error" aria-live="polite"></span>
    </div>
    <div class="field">
      <label class="field__label" for="project-desc">${t("projects.form.description")}</label>
      <textarea class="field__input" id="project-desc" name="description" rows="3" maxlength="200" placeholder="${t("projects.form.descriptionPh")}">${project.description ?? ""}</textarea>
      <span class="field__error" aria-live="polite"></span>
    </div>
    <fieldset class="field color-picker">
      <legend class="field__label">${t("projects.form.color")}</legend>
      <div class="color-picker__options">
        ${YARN_COLORS.map((c, i) => html`<label class="color-swatch cover--${c}" title="${t(`colors.${c}`)}">
          <input type="radio" name="color" value="${c}" ${(project.color ?? "sky") === c || (!project.color && i === 0) ? "checked" : ""}>
          <span class="sr-only">${t(`colors.${c}`)}</span>
        </label>`)}
      </div>
    </fieldset>
    <div class="btn-row"><button type="submit" class="btn btn--primary">${project.id ? t("projects.form.save") : t("projects.form.create")}</button><button type="button" class="btn btn--outline" data-close>${t("common.cancel")}</button></div>
  </form>`;
}

export async function renderProjects(el, ctx) {
  const { user, course, isTeacher } = ctx;
  const projects = await getProjects(course.id);
  const mine = projects.filter((p) => p.ownerId === user.id);
  const others = projects.filter((p) => p.ownerId !== user.id);

  render(
    el,
    html`${SectionHeader({ id: "projects", title: t("ws.nav.projects"), subtitle: isTeacher ? t("projects.subtitleTeacher") : t("projects.subtitle") })}
    ${isTeacher
      ? html`<button type="button" class="new-project" data-new-project>${icon("plus")} ${t("projects.new")}</button>
          <h3 class="subhead">${t("projects.yourExamples")}</h3>
          <div class="project-grid">${mine.length ? mine.map((p) => ProjectCard(p, user)) : html`<p class="muted">${t("projects.noneYours")}</p>`}</div>
          <h3 class="subhead">${t("projects.students")}</h3>
          <div class="project-grid">${others.length ? others.map((p) => ProjectCard(p, user)) : Empty({ text: t("projects.noneOthers"), mood: "thinking" })}</div>`
      : projects.length
        ? html`${mine.length ? html`<h3 class="subhead">${t("projects.yours")}</h3><div class="project-grid">${mine.map((p) => ProjectCard(p, user))}</div>` : ""}
            <h3 class="subhead">${t("projects.classProjects")}</h3>
            <div class="project-grid">${others.map((p) => ProjectCard(p, user))}</div>`
        : Empty({ text: t("projects.noneStudent"), mood: "thinking" })}`,
  );

  const openForm = (project) =>
    openModal({
      title: project ? t("projects.editTitle") : t("projects.newTitle"),
      content: ProjectForm(project ?? {}),
      onOpen(dialog, close) {
        const form = qs("#project-form", dialog);
        const validation = bindValidation(form, {
          title: (v) => textLength(v, { min: 3, max: 60, label: t("projects.form.title") }),
          description: (v) => textLength(v, { max: 200 }),
        });
        form.addEventListener("submit", async (event) => {
          event.preventDefault();
          if (!validation.validateAll()) return;
          const data = validation.values();
          await withBusy(qs("button[type='submit']", form), t("common.saving"), async () => {
            if (project) await updateProject(project.id, user, data);
            else await createProject(course.id, user, data);
          });
          close();
          toast(project ? t("projects.saved") : t("projects.created"));
          renderProjects(el, ctx);
        });
      },
    });

  // Only teachers create projects; students work on the ones their teacher shares
  qs("[data-new-project]", el)?.addEventListener("click", () => openForm(null));

  el.onclick = (event) => {
    const open = event.target.closest("[data-open-project]");
    if (!open) return;
    const project = projects.find((p) => p.id === open.dataset.openProject);
    const owned = project.ownerId === user.id;
    openModal({
      title: project.title,
      content: html`<div class="project-detail cover--${project.color}">${YarnBall({ color: "white", size: 72 })}</div>
        <p>${project.description}</p>
        <p class="muted small">${owned ? t("projects.editorOwn") : t("projects.editorView")}</p>
        <div class="btn-row">
          <a class="btn btn--primary" href="${ROUTES.solve}?project=${encodeURIComponent(project.id)}" data-open-editor>${icon("blocks")} ${owned ? t("projects.openEditor") : t("projects.viewEditor")}</a>
          <button type="button" class="btn btn--outline" data-ask-tutor>${icon("chat")} ${t("projects.askTutor")}</button>
          ${owned ? html`<button type="button" class="btn btn--outline" data-edit>${icon("edit")} ${t("common.edit")}</button><button type="button" class="btn btn--danger" data-delete>${icon("trash")} ${t("common.delete")}</button>` : ""}
        </div>
        <div class="confirm-row" hidden>
          <p>${t("projects.confirmDelete")}</p>
          <div class="btn-row"><button type="button" class="btn btn--danger" data-confirm-delete>${t("common.delete")}</button><button type="button" class="btn btn--outline" data-cancel-delete>${t("common.cancel")}</button></div>
        </div>`,
      onOpen(dialog, close) {
        qs("[data-ask-tutor]", dialog).addEventListener("click", () => {
          close();
          ctx.askTutor({ title: project.title });
        });
        qs("[data-edit]", dialog)?.addEventListener("click", () => {
          close();
          openForm(project);
        });
        qs("[data-delete]", dialog)?.addEventListener("click", () => {
          qs(".confirm-row", dialog).hidden = false;
          qs("[data-confirm-delete]", dialog).focus();
        });
        qs("[data-cancel-delete]", dialog)?.addEventListener("click", () => (qs(".confirm-row", dialog).hidden = true));
        qs("[data-confirm-delete]", dialog)?.addEventListener("click", async () => {
          await deleteProject(project.id, user);
          close();
          toast(t("projects.deleted"));
          renderProjects(el, ctx);
        });
      },
    });
  };
}
