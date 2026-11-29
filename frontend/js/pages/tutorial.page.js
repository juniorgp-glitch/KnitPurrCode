/**
 * Layer 1 (pages): "Run a test" — the first-time tutorial. MichiCode is the teacher: step by step,
 * with everything in shadow except what you have to do, you open a block family, drag a block to
 * the board, tie it to the program with its yarn thread, type the text, look at the generated C
 * code and run it. No account needed; at the end you sign in (if you were not) and go on to the
 * challenges by difficulty (Easy → Hacker).
 */
import { createCoach } from "../components/coach.js";
import { icon } from "../components/icons.js";
import { Logo } from "../components/navbar.js";
import * as learningApi from "../api/learning.api.js";
import * as rewardsApi from "../api/rewards.api.js";
import { MASCOT, ROUTES } from "../config/constants.js";
import { createBlockEditor } from "../editor/editor.js";
import { t } from "../i18n/index.js";
import { getCurrentUser } from "../services/auth.service.js";
import { html, qs, render } from "../utils/dom.js";

const START = "#include <stdio.h>\n\nint main() {\n    return 0;\n}\n";

export function initTutorialPage() {
  const root = qs("#app-content");
  render(
    root,
    html`<div class="tut">
      <header class="tut__header">
        <a class="navbar__brand" href="${ROUTES.home}" aria-label="${t("nav.home")}">${Logo()}</a>
        <div class="tut__title"><span class="tut__eyebrow">${t("tutorialRun.eyebrow")}</span><strong>${t("tutorialRun.title")}</strong></div>
        <ol class="tut__progress" aria-label="${t("tutorialRun.progress")}"></ol>
      </header>
      <main class="tut__main" id="main">
        <div class="tut__editor"></div>
        <section class="console tut__console" aria-label="${t("solve.console")}">
          <div class="console__bar">
            <button type="button" class="btn btn--primary" data-tut-run>${icon("play")} ${t("solve.run")}</button>
            <span class="console__status" role="status" aria-live="polite"></span>
          </div>
          <div class="console__out"><span class="example__label">${t("solve.output")}</span><pre class="io-block console__pre" data-tut-out></pre></div>
        </section>
      </main>
    </div>`,
  );

  const editor = createBlockEditor(qs(".tut__editor", root), { lang: "c", code: START });
  editor.setView("blocks");
  // Start with every block family folded, so "Console" is visible without scrolling
  qs("[data-toggle-cat][aria-expanded='true']", root)?.click();
  const outEl = qs("[data-tut-out]", root);
  const statusEl = qs(".console__status", root);
  let lastOutput = "";

  qs("[data-tut-run]", root).addEventListener("click", async () => {
    statusEl.textContent = t("solve.compiling");
    try {
      const result = await learningApi.tutorialRun({ code: editor.getCode() });
      if (!result.compile.ok) {
        editor.setDiagnostics(result.compile.diagnostics);
        statusEl.textContent = t("solve.compileFail");
        outEl.textContent = "";
        return;
      }
      lastOutput = result.run?.stdout ?? "";
      outEl.textContent = lastOutput || t("solve.emptyOutput");
      statusEl.textContent = t("solve.overlayRan");
    } catch {
      statusEl.textContent = t("errors.generic");
    }
  });

  const code = () => editor.getCode();
  const hasPrintf = () => /printf\s*\(/.test(code());
  const STEPS = [
    { id: "hello" },
    { id: "family", targets: ["[data-toggle-cat='io']"], check: () => qs("[data-toggle-cat='io']")?.getAttribute("aria-expanded") === "true" },
    { id: "drag", place: "inside", avoid: [".kbe__palette [data-palette='printf']", ".kb-program > .kb-stack > .kb-stmt", ".kb-spool", ".kb-cat"], targets: [".kbe__palette [data-palette='printf']", ".kbe__canvas"], check: () => editor.looseCount() > 0 || hasPrintf() },
    { id: "tie", place: "inside", avoid: [".kb-loose", ".kb-program > .kb-stack > .kb-stmt", ".kb-spool", ".kb-cat"], targets: [".kb-loose", ".kb-program", ".kbe__canvas"], skip: () => editor.looseCount() === 0 && hasPrintf(), check: () => editor.looseCount() === 0 && hasPrintf() },
    { id: "text", targets: [".kb-program .kb-stmt[data-cat='io']"], check: () => /MichiCode/i.test(code()) },
    { id: "code", targets: ["[data-view-btn='code']"], check: () => editor.getView() === "code" },
    { id: "semicolon", place: "inside", targets: [".kbe__code"] },
    { id: "run", targets: ["[data-tut-run]", ".tut__console"], check: () => /MichiCode/i.test(lastOutput) },
    { id: "done" },
  ];
  const progress = qs(".tut__progress", root);
  const coach = createCoach({ onSkip: () => finish(true) });
  let index = 0;
  let timer = null;

  function paintProgress() {
    render(progress, html`${STEPS.map((s, i) => html`<li class="${i < index ? "is-done" : i === index ? "is-current" : ""}" title="${t(`tutorialRun.steps.${s.id}.title`)}"></li>`)}`);
  }

  function go(i) {
    clearInterval(timer);
    index = i;
    const step = STEPS[i];
    if (!step) return finish(false);
    if (step.skip?.()) return go(i + 1);
    paintProgress();
    if (step.id === "done") return finish(false);
    coach.show({
      index: i,
      total: STEPS.length - 1,
      title: t(`tutorialRun.steps.${step.id}.title`),
      text: t(`tutorialRun.steps.${step.id}.text`),
      targets: step.targets,
      place: step.place,
      avoid: step.avoid,
      action: Boolean(step.check),
      onNext: () => go(i + 1),
    });
    if (step.check) {
      timer = setInterval(() => {
        if (step.check()) {
          clearInterval(timer);
          coach.done();
          setTimeout(() => go(i + 1), 650);
        }
      }, 300);
    }
  }

  async function finish(skipped) {
    clearInterval(timer);
    coach.hide();
    index = STEPS.length;
    paintProgress();
    const user = getCurrentUser();
    if (user && !skipped) await rewardsApi.tutorialComplete().catch(() => {});
    const next = user ? ROUTES.classrooms : `${ROUTES.login}?next=${encodeURIComponent(ROUTES.classrooms)}${skipped ? "" : "&tutorial=done"}`;
    const card = document.createElement("div");
    card.className = "tut-done";
    render(
      card,
      html`<div class="tut-done__card" role="dialog" aria-modal="true">
        <img src="${skipped ? MASCOT.thinking : MASCOT.success}" alt="" width="220" height="250">
        <h2>${t(skipped ? "tutorialRun.skippedTitle" : "tutorialRun.doneTitle")}</h2>
        <p>${t(user ? "tutorialRun.doneUser" : "tutorialRun.doneGuest")}</p>
        <div class="btn-row">
          <a class="btn btn--primary" href="${next}">${t(user ? "tutorialRun.toChallenges" : "tutorialRun.toLogin")}</a>
          <button type="button" class="btn btn--ghost" data-stay>${t("tutorialRun.stay")}</button>
        </div>
      </div>`,
    );
    document.body.append(card);
    card.querySelector("[data-stay]").addEventListener("click", () => card.remove());
  }

  setTimeout(() => go(0), 500);
}
