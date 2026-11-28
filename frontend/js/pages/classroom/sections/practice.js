/** Classroom section: Practice — the course's six graded challenges (easy → hacker). */
import { icon } from "../../../components/icons.js";
import { LevelBadge } from "../../../components/solve/brief.js";
import { Badge } from "../../../components/ui.js";
import { ROUTES } from "../../../config/constants.js";
import { t } from "../../../i18n/index.js";
import { errorMessage } from "../../../services/auth.service.js";
import { courseExercises, levelLabel, LEVELS, resultStatus } from "../../../services/learning.service.js";
import { html, qs, qsa, render } from "../../../utils/dom.js";
import { Empty, SectionHeader, StatusBadge } from "./shared.js";

export async function renderPractice(el, ctx) {
  let data;
  try {
    data = await courseExercises(ctx.course.id);
  } catch (error) {
    render(el, html`${SectionHeader({ id: "practice", title: t("ws.nav.practice"), subtitle: t("practice.subtitle") })}<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
    return;
  }
  const items = data.exercises;
  let filter = "all";

  const Card = (e) => {
    const status = resultStatus(e.result);
    return html`<article class="card card--hover practice-card practice-card--${e.levelKey}">
      <div class="practice-card__top">${LevelBadge(e.level)}${Badge(e.lang === "cpp" ? "C++" : "C", "plain")}<span class="small muted">${icon("clock")} ${t("content.minutes", { count: e.minutes })}</span></div>
      <h3>${e.title}</h3>
      <p class="muted small practice-card__summary">${e.statement.split("\n")[0]}</p>
      <div class="practice-card__foot">
        ${ctx.isTeacher ? "" : StatusBadge(status)}
        ${e.result?.firstTry ? html`<span class="badge badge--ok" title="${t("practice.firstTry")}">✦ ${t("practice.firstTryShort")}</span>` : ""}
        <a class="btn ${status === "completed" ? "btn--outline" : "btn--primary"} btn--sm" href="${ROUTES.solve}?exercise=${encodeURIComponent(e.slug)}" data-solve="${e.slug}">${icon("blocks")} ${ctx.isTeacher ? t("practice.try") : status === "completed" ? t("practice.again") : t("practice.solve")}</a>
      </div>
    </article>`;
  };

  const List = () => {
    const visible = items.filter((e) => filter === "all" || String(e.level) === filter);
    return visible.length ? html`<div class="grid grid--2">${visible.map(Card)}</div>` : Empty({ text: t("practice.empty"), mood: "thinking" });
  };

  const done = items.filter((e) => e.result?.passed).length;
  render(
    el,
    html`${SectionHeader({ id: "practice", title: t("ws.nav.practice"), subtitle: t("practice.subtitle") })}
    ${ctx.isTeacher ? "" : html`<p class="practice-progress">${t("practice.progress", { done, total: items.length })}</p>`}
    <div class="tabs tabs--wrap" role="tablist" aria-label="${t("practice.filter")}">
      ${["all", ...LEVELS.map(String)].map((f) => html`<button type="button" role="tab" data-filter="${f}" aria-selected="${String(f === filter)}">${f === "all" ? t("practice.all") : levelLabel(Number(f))}</button>`)}
    </div>
    <div class="practice-list"></div>`,
  );

  const listEl = qs(".practice-list", el);
  render(listEl, List());

  el.onclick = (event) => {
    const tab = event.target.closest("[data-filter]");
    if (!tab) return;
    filter = tab.dataset.filter;
    qsa("[data-filter]", el).forEach((b) => b.setAttribute("aria-selected", String(b === tab)));
    render(listEl, List());
  };
}
