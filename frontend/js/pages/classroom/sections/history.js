/**
 * Classroom section (teacher only): Git-style history. Every Submit is a saved version; pick a
 * student (and optionally a challenge), open a version to see its code, errors and results,
 * or tick two versions to compare them line by line. Students never commit by hand.
 */
import { InlineLoader } from "../../../components/yarn-loader.js";
import { DiffView, Results } from "../../../components/solve/brief.js";
import { loc, t } from "../../../i18n/index.js";
import { errorMessage } from "../../../services/auth.service.js";
import { getSubmission } from "../../../services/learning.service.js";
import { classroomOverview, studentHistory } from "../../../services/supervision.service.js";
import { html, qs, render } from "../../../utils/dom.js";
import { formatDateTime } from "../../../utils/text.js";
import { Empty, SectionHeader } from "./shared.js";

export async function renderHistory(el, ctx) {
  let overview;
  try {
    overview = await classroomOverview(ctx.course.id);
  } catch (error) {
    render(el, html`${SectionHeader({ id: "history", title: t("ws.nav.history"), subtitle: t("history.subtitle") })}<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
    return;
  }
  const preset = ctx.consumeHistoryTarget?.() ?? {};
  // Start on a student who has submitted something (so the history is never empty by default)
  const withWork = overview.students.find((s) => Object.values(s.results ?? {}).some((r) => r.attempts > 0));
  const state = { student: preset.student ?? withWork?.id ?? overview.students[0]?.id ?? "", exercise: preset.exercise ?? "", picked: [], items: [] };
  const titles = new Map(overview.exercises.map((e) => [e.slug, e.title]));
  const requirementLabels = new Map(overview.exercises.flatMap((e) => (e.requirements ?? []).map((r) => [r.id, loc(r.label)])));

  render(
    el,
    html`${SectionHeader({ id: "history", title: t("ws.nav.history"), subtitle: t("history.subtitle") })}
    <div class="card history-filters">
      <label class="field"><span class="label">${t("history.student")}</span>
        <select class="input" data-student>${overview.students.map((s) => html`<option value="${s.id}" ${s.id === state.student ? "selected" : ""}>${s.name}</option>`)}</select></label>
      <label class="field"><span class="label">${t("history.exercise")}</span>
        <select class="input" data-exercise><option value="">${t("history.allExercises")}</option>${overview.exercises.map((e) => html`<option value="${e.slug}" ${e.slug === state.exercise ? "selected" : ""}>${e.title}</option>`)}</select></label>
    </div>
    <div class="history-layout">
      <div class="history-versions card"></div>
      <div class="history-view"></div>
    </div>`,
  );
  const versionsEl = qs(".history-versions", el);
  const viewEl = qs(".history-view", el);

  async function load() {
    state.picked = [];
    render(viewEl, Empty({ text: t("history.pickHelp"), mood: "normal" }));
    if (!state.student) {
      render(versionsEl, Empty({ text: t("history.noStudents"), mood: "thinking" }));
      return;
    }
    render(versionsEl, InlineLoader());
    try {
      state.items = (await studentHistory(ctx.course.id, state.student, state.exercise || undefined)).submissions;
    } catch (error) {
      render(versionsEl, html`<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
      return;
    }
    renderVersions();
    if (state.items.length) showVersion(state.items[0].id); // the latest version, with its changes
  }

  function renderVersions() {
    if (!state.items.length) {
      render(versionsEl, Empty({ text: t("history.empty"), mood: "thinking" }));
      return;
    }
    render(
      versionsEl,
      html`<p class="small muted">${t("solve.historyHelp")}</p>
      <ul class="history-list">${state.items.map(
        (s) => html`<li class="history-item ${state.picked.includes(s.id) ? "is-selected" : ""}">
          <label class="history-item__pick"><input type="checkbox" data-pick="${s.id}" ${state.picked.includes(s.id) ? "checked" : ""} aria-label="${t("solve.compareThis", { n: s.version })}"></label>
          <button type="button" class="history-item__main" data-version="${s.id}">
            <strong>${titles.get(s.exercise) ?? s.exercise} · ${t("solve.version", { n: s.version })}</strong>
            <span class="small muted">${formatDateTime(s.createdAt)}</span>
          </button>
          <span class="badge ${s.passed ? "badge--ok" : s.compileOk ? "badge--warn" : "badge--danger"}">${s.passed ? t("solve.passedShort") : s.compileOk ? `${s.score}%` : t("solve.compileFailShort")}</span>
        </li>`,
      )}</ul>`,
    );
  }

  async function showVersion(id) {
    render(viewEl, InlineLoader());
    const sub = await getSubmission(id);
    // Git-style: what changed since the previous version of the same challenge
    const previousItem = state.items.find((s) => s.exercise === sub.exercise && s.version === sub.version - 1);
    const previous = previousItem ? await getSubmission(previousItem.id) : null;
    render(
      viewEl,
      html`<div class="card version-view">
        <div class="version-view__head"><strong>${titles.get(sub.exercise) ?? sub.exercise} · ${t("solve.version", { n: sub.version })}</strong><span class="small muted">${formatDateTime(sub.createdAt)}</span></div>
        ${previous
          ? html`<h3 class="h5 version-view__sub">${t("history.changesSince", { n: previous.version })}</h3>${DiffView(previous, sub)}`
          : html`<h3 class="h5 version-view__sub">${t("history.firstVersion")}</h3><pre class="io-block code-block">${sub.code}</pre>`}
        <h3 class="h5 version-view__sub">${t("history.resultsOf", { n: sub.version })}</h3>
        ${Results({ ...sub, compile: { ok: sub.compileOk, diagnostics: sub.diagnostics }, requirements: sub.requirements.map((r) => ({ ...r, label: requirementLabels.get(r.id) ?? r.id })) })}
      </div>`,
    );
  }

  async function showDiff() {
    const items = await Promise.all(state.picked.map((id) => getSubmission(id)));
    const [older, newer] = items[0].createdAt < items[1].createdAt ? items : [items[1], items[0]];
    render(viewEl, html`<div class="card">${DiffView(older, newer)}</div>`);
  }

  el.addEventListener("change", async (event) => {
    if (event.target.matches("[data-student]")) {
      state.student = event.target.value;
      await load();
    } else if (event.target.matches("[data-exercise]")) {
      state.exercise = event.target.value;
      await load();
    } else if (event.target.matches("[data-pick]")) {
      const id = Number(event.target.dataset.pick);
      state.picked = event.target.checked ? [...state.picked.filter((x) => x !== id), id].slice(-2) : state.picked.filter((x) => x !== id);
      renderVersions();
      if (state.picked.length === 2) await showDiff();
    }
  });
  el.addEventListener("click", (event) => {
    const v = event.target.closest("[data-version]");
    if (v) showVersion(v.dataset.version);
  });

  await load();
}
