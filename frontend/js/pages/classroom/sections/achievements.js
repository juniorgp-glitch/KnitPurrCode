/**
 * Classroom section: Achievements mode. The class's six challenges as a ladder of levels
 * (Easy → Normal → Hard → Extreme → Expert → Hacker, the last one). Each step is unlocked by
 * passing the previous one; Hacker everything and "all first try" unlock name colours that the
 * student picks in Settings. The teacher sees how many students reached each level.
 */
import { icon } from "../../../components/icons.js";
import { UserName } from "../../../components/user-name.js";
import { ROUTES } from "../../../config/constants.js";
import { t } from "../../../i18n/index.js";
import { errorMessage, getCurrentUser } from "../../../services/auth.service.js";
import { courseExercises, levelLabel, myProgress } from "../../../services/learning.service.js";
import { askClassAssistant } from "../../../services/teacher-assistant.service.js";
import { html, render } from "../../../utils/dom.js";
import { SectionHeader } from "./shared.js";

const MEDALS = ["🧶", "🐾", "🎀", "🔥", "🏅", "⌨"];

export async function renderAchievements(el, ctx) {
  const header = SectionHeader({ id: "achievements", title: t("ws.nav.achievements"), subtitle: t("logros.subtitle") });
  let data;
  let extra;
  try {
    [data, extra] = await Promise.all([
      courseExercises(ctx.course.id),
      ctx.isTeacher ? askClassAssistant(ctx.course.id, "resumen") : myProgress(),
    ]);
  } catch (error) {
    render(el, html`${header}<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
    return;
  }
  const items = [...data.exercises].sort((a, b) => a.level - b.level);

  if (ctx.isTeacher) {
    const total = extra.students || 0;
    render(
      el,
      html`${header}
      <ol class="logros-ladder">
        ${items.map((e, i) => {
          const passed = extra.exercises?.find((x) => x.level === e.level)?.passed ?? 0;
          const pct = total ? Math.round((passed / total) * 100) : 0;
          return html`<li class="logro logro--l${e.level} ${passed ? "is-done" : ""}">
            <span class="logro__medal" aria-hidden="true">${MEDALS[i] ?? "★"}</span>
            <div class="logro__body">
              <span class="logro__level">${levelLabel(e.level)}</span>
              <strong>${e.title}</strong>
              <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
              <span class="small muted">${t("logros.teacherCount", { done: passed, total })}</span>
            </div>
          </li>`;
        })}
      </ol>`,
    );
    return;
  }

  const unlocked = new Set(extra.achievements ?? []);
  let reachable = true;
  const user = getCurrentUser();
  const steps = items.map((e) => {
    const done = Boolean(e.result?.passed);
    const state = done ? "done" : reachable ? "next" : "locked";
    if (!done) reachable = false;
    return { e, state };
  });
  const doneCount = steps.filter((s) => s.state === "done").length;

  render(
    el,
    html`${header}
    <div class="logros-summary card">
      <div class="logros-summary__count"><strong>${doneCount}</strong><span>/ ${steps.length}</span></div>
      <p>${doneCount === steps.length ? t("logros.allDone") : t("logros.nextHint")}</p>
    </div>
    <ol class="logros-ladder">
      ${steps.map(({ e, state }, i) => html`<li class="logro logro--l${e.level} is-${state}">
        <span class="logro__medal" aria-hidden="true">${state === "locked" ? "🔒" : MEDALS[i] ?? "★"}</span>
        <div class="logro__body">
          <span class="logro__level">${levelLabel(e.level)}</span>
          <strong>${e.title}</strong>
          <span class="small muted">${t(`logros.state.${state}`)}${e.result?.firstTry ? ` · ✦ ${t("practice.firstTryShort")}` : ""}</span>
        </div>
        ${state === "locked" ? "" : html`<a class="btn ${state === "done" ? "btn--outline" : "btn--primary"} btn--sm" href="${ROUTES.solve}?exercise=${encodeURIComponent(e.slug)}">${icon("blocks")} ${state === "done" ? t("practice.again") : t("practice.solve")}</a>`}
      </li>`)}
    </ol>
    <section class="logros-colors">
      <h3 class="h4">${t("logros.colorsTitle")}</h3>
      <div class="grid grid--2">
        ${["hacker", "flawless"].map((key) => html`<div class="card logros-color ${unlocked.has(key) ? "is-done" : ""}">
          <span class="logros-color__preview">${UserName(user.name.split(" ")[0], key)}</span>
          <strong>${t(`achievements.badge.${key}`)}</strong>
          <p class="small muted">${t(`achievements.how.${key}`)}</p>
          <span class="small">${unlocked.has(key) ? t("achievements.unlockedLabel") : t("achievements.progress", { done: extra[key]?.done ?? 0, total: extra[key]?.total ?? 0 })}</span>
        </div>`)}
      </div>
      <a class="btn btn--ghost btn--sm" href="${ROUTES.settings}#achievements">${icon("settings")} ${t("logros.chooseColor")}</a>
    </section>`,
  );
}
