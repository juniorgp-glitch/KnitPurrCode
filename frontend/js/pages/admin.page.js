/**
 * Layer 1 (pages): administration panel — incidents reported by students and teachers.
 * Only admins can open it (the API enforces it too: every admin endpoint checks the role).
 */
import { icon } from "../components/icons.js";
import { toast } from "../components/toast.js";
import { MASCOT, ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, requireAuth, roleLabel } from "../services/auth.service.js";
import { adminIncidents, updateIncident } from "../services/feedback.service.js";
import { html, qs, render } from "../utils/dom.js";
import { formatDateTime, normalize } from "../utils/text.js";

const STATUSES = ["open", "in_progress", "resolved", "dismissed"];
const CATEGORIES = ["bug", "content", "account", "classroom", "abuse", "other", "integrity"];
const TONE = { open: "danger", in_progress: "warn", resolved: "ok", dismissed: "" };

export async function initAdminPage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const header = qs("#app-header");
  const content = qs("#app-content");

  if (user.role !== "admin") {
    render(content, html`<div class="container ws-error"><img src="${MASCOT.angry}" alt="" width="180" height="200"><h2>${t("admin.forbiddenTitle")}</h2><p>${t("admin.forbiddenText")}</p><a class="btn btn--primary" href="${ROUTES.classrooms}">${icon("arrowLeft")} ${t("ws.back")}</a></div>`);
    return;
  }

  render(header, html`<div class="container app-header__inner"><div><h1>${t("admin.title")}</h1><p>${t("admin.subtitle")}</p></div></div>`);

  const filters = { status: "", category: "", search: "" };
  let data = { incidents: [], counts: {}, total: 0 };

  render(
    content,
    html`<div class="container admin">
      <div class="admin-stats" aria-live="polite"></div>
      <div class="card admin-filters">
        <label class="field"><span class="label">${t("admin.filterStatus")}</span>
          <select class="input" data-filter="status"><option value="">${t("admin.all")}</option>${STATUSES.map((s) => html`<option value="${s}">${t(`incidents.status.${s}`)}</option>`)}</select></label>
        <label class="field"><span class="label">${t("admin.filterCategory")}</span>
          <select class="input" data-filter="category"><option value="">${t("admin.all")}</option>${CATEGORIES.map((c) => html`<option value="${c}">${t(`incidents.categories.${c}`)}</option>`)}</select></label>
        <label class="field admin-filters__search"><span class="label">${t("admin.search")}</span>
          <input class="input" type="search" data-filter="search" placeholder="${t("admin.searchPh")}"></label>
        <button type="button" class="btn btn--outline" data-reload>${icon("refresh")} ${t("admin.reload")}</button>
      </div>
      <div class="admin-list" aria-live="polite"></div>
    </div>`,
  );

  const statsEl = qs(".admin-stats", content);
  const listEl = qs(".admin-list", content);

  function renderStats() {
    render(
      statsEl,
      html`<div class="stat-card"><strong>${data.total}</strong><span>${t("admin.total")}</span></div>
      ${STATUSES.map((s) => html`<div class="stat-card stat-card--${s}"><strong>${data.counts[s] ?? 0}</strong><span>${t(`incidents.status.${s}`)}</span></div>`)}`,
    );
  }

  function visible() {
    const q = normalize(filters.search);
    return data.incidents.filter((i) => !q || normalize(`${i.reporterName} ${i.description} ${i.page}`).includes(q));
  }

  function renderList() {
    const items = visible();
    if (!items.length) {
      render(listEl, html`<div class="empty card"><img src="${MASCOT.normal}" alt="" width="130" height="150"><p>${t("admin.empty")}</p></div>`);
      return;
    }
    render(
      listEl,
      html`<div class="card table-wrap">
        <table class="table admin-table">
          <caption class="sr-only">${t("admin.caption")}</caption>
          <thead><tr>
            <th scope="col">${t("admin.col.date")}</th><th scope="col">${t("admin.col.user")}</th><th scope="col">${t("admin.col.role")}</th>
            <th scope="col">${t("admin.col.category")}</th><th scope="col">${t("admin.col.description")}</th><th scope="col">${t("admin.col.status")}</th>
          </tr></thead>
          <tbody>${items.map(
            (i) => html`<tr data-id="${i.id}">
              <td class="nowrap">${formatDateTime(i.createdAt)}<br><span class="small muted">#${i.id}</span></td>
              <td>${i.reporterName}</td>
              <td>${roleLabel(i.reporterRole)}</td>
              <td><span class="badge badge--plain">${t(`incidents.categories.${i.category}`)}</span>${i.source === "michicode" ? html`<br><span class="badge badge--warn">${t("admin.automatic")}</span>` : ""}</td>
              <td class="admin-desc">
                <p>${i.description}</p>
                ${i.page ? html`<p class="small muted">${icon("monitor")} ${i.page}</p>` : ""}
                <details class="admin-note"><summary>${i.adminNote ? t("admin.noteEdit") : t("admin.noteAdd")}</summary>
                  <textarea class="input" rows="2" maxlength="2000" data-note>${i.adminNote}</textarea>
                  <button type="button" class="btn btn--outline btn--sm" data-save-note>${t("admin.noteSave")}</button>
                </details>
                ${i.adminNote ? html`<p class="small admin-note__text">${icon("edit")} ${i.adminNote}</p>` : ""}
              </td>
              <td>
                <span class="badge badge--${TONE[i.status]}">${t(`incidents.status.${i.status}`)}</span>
                <label class="sr-only" for="st-${i.id}">${t("admin.changeStatus")}</label>
                <select class="input input--sm" id="st-${i.id}" data-status>${STATUSES.map((s) => html`<option value="${s}" ${s === i.status ? "selected" : ""}>${t(`incidents.status.${s}`)}</option>`)}</select>
                <span class="small muted">${t("admin.updated", { date: formatDateTime(i.updatedAt) })}</span>
              </td>
            </tr>`,
          )}</tbody>
        </table>
      </div>`,
    );
  }

  async function load() {
    render(listEl, html`<div class="section-loading"><span class="spinner"></span>${t("common.loading")}</div>`);
    try {
      data = await adminIncidents({ status: filters.status || undefined, category: filters.category || undefined });
      renderStats();
      renderList();
    } catch (error) {
      render(listEl, html`<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
    }
  }

  async function patch(id, change) {
    try {
      const updated = await updateIncident(id, change);
      data.incidents = data.incidents.map((i) => (i.id === updated.id ? updated : i));
      toast(t("admin.saved"));
      await load();
    } catch (error) {
      toast(errorMessage(error));
    }
  }

  content.addEventListener("change", (event) => {
    const filter = event.target.closest("[data-filter]");
    if (filter && filter.dataset.filter !== "search") {
      filters[filter.dataset.filter] = filter.value;
      load();
      return;
    }
    const status = event.target.closest("[data-status]");
    if (status) patch(Number(status.closest("tr").dataset.id), { status: status.value });
  });
  content.addEventListener("input", (event) => {
    if (event.target.matches("[data-filter='search']")) {
      filters.search = event.target.value;
      renderList();
    }
  });
  content.addEventListener("click", (event) => {
    if (event.target.closest("[data-reload]")) load();
    const save = event.target.closest("[data-save-note]");
    if (save) {
      const row = save.closest("tr");
      patch(Number(row.dataset.id), { adminNote: qs("[data-note]", row).value });
    }
  });

  await load();
}
