/** Classroom section: Practice — ungraded block challenges with difficulty filter. */
import { icon } from "../../../components/icons.js";
import { openModal } from "../../../components/modal.js";
import { Badge, BlockPreview } from "../../../components/ui.js";
import { t } from "../../../i18n/index.js";
import { difficultyLabel } from "../../../services/classroom.service.js";
import { getPractice } from "../../../services/coursework.service.js";
import { html, qs, qsa, render } from "../../../utils/dom.js";
import { Empty, SectionHeader } from "./shared.js";

export async function renderPractice(el, ctx) {
  const items = await getPractice(ctx.course.id);
  let filter = "all";

  const List = () => {
    const visible = items.filter((p) => filter === "all" || String(p.difficulty) === filter);
    return visible.length
      ? html`<div class="grid grid--2">${visible.map((p) => html`<article class="card card--hover practice-card">
          <div class="practice-card__top">${Badge(p.concept, "info")} ${Badge(difficultyLabel(p.difficulty), "plain")}<span class="small muted">${icon("clock")} ${t("content.minutes", { count: p.minutes })}</span></div>
          <h3>${p.title}</h3>
          <p class="muted small">${p.description}</p>
          <button type="button" class="btn btn--outline btn--sm" data-practice="${p.id}">${icon("play")} ${t("practice.open")}</button>
        </article>`)}</div>`
      : Empty({ text: t("practice.empty"), mood: "thinking" });
  };

  render(
    el,
    html`${SectionHeader({ id: "practice", title: t("ws.nav.practice"), subtitle: t("practice.subtitle") })}
    <div class="tabs" role="tablist" aria-label="${t("practice.filter")}">
      ${["all", "1", "2", "3"].map((f) => html`<button type="button" role="tab" data-filter="${f}" aria-selected="${String(f === filter)}">${f === "all" ? t("practice.all") : difficultyLabel(Number(f))}</button>`)}
    </div>
    <div class="practice-list"></div>`,
  );

  const listEl = qs(".practice-list", el);
  render(listEl, List());

  el.onclick = (event) => {
    const tab = event.target.closest("[data-filter]");
    if (tab) {
      filter = tab.dataset.filter;
      qsa("[data-filter]", el).forEach((b) => b.setAttribute("aria-selected", String(b === tab)));
      render(listEl, List());
      return;
    }
    const open = event.target.closest("[data-practice]");
    if (!open) return;
    const p = items.find((i) => i.id === open.dataset.practice);
    openModal({
      title: p.title,
      size: "wide",
      content: html`<div class="activity__meta">${Badge(p.concept, "info")} ${Badge(difficultyLabel(p.difficulty), "plain")}</div>
        <p style="margin-top:var(--space-4)">${p.description}</p>
        <div class="activity-detail__blocks">${BlockPreview(p.blocks)}</div>
        <p class="muted small">${t("practice.howTo")}</p>
        <div class="btn-row"><button type="button" class="btn btn--primary" data-ask autofocus>${icon("chat")} ${t("practice.askTutor")}</button><button type="button" class="btn btn--outline" data-close>${t("common.close")}</button></div>`,
      onOpen(dialog, close) {
        qs("[data-ask]", dialog).addEventListener("click", () => {
          close();
          ctx.askTutor({ title: p.title });
        });
      },
    });
  };
}
