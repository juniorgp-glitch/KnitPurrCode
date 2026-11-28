/** Layer 2: self-check quiz runner (exam practice). One question at a time, explanation after answering. */
import { MASCOT } from "../config/constants.js";
import { highlight } from "../editor/code-view.js";
import { t } from "../i18n/index.js";
import { html, qs, raw, render } from "../utils/dom.js";
import { icon } from "./icons.js";
import { BlockPreview, ProgressBar } from "./ui.js";

/**
 * runQuiz(container, exam, { onFinish(score, total), onExit() })
 * exam.questions: [{ prompt, options[], answer, explanation, code? }]
 */
export function runQuiz(container, exam, { onFinish, onExit }) {
  const total = exam.questions.length;
  let index = 0;
  let score = 0;
  let answered = null;
  const answers = [];

  function drawQuestion() {
    const q = exam.questions[index];
    render(
      container,
      html`<div class="quiz card">
        <div class="quiz__top">
          <button type="button" class="btn btn--ghost btn--sm" data-quiz-exit>${icon("arrowLeft")} ${t("exam.exit")}</button>
          <span class="muted small">${t("exam.questionOf", { current: index + 1, total })}</span>
        </div>
        ${ProgressBar(((index + (answered !== null ? 1 : 0)) / total) * 100, { label: t("exam.progress") })}
        <h3 class="quiz__prompt">${q.prompt}</h3>
        ${q.code ? html`<pre class="quiz__code"><code>${raw(highlight(q.code))}</code></pre>` : q.blocks ? html`<div class="activity-detail__blocks">${BlockPreview(q.blocks)}</div>` : ""}
        <div class="quiz__options" role="radiogroup" aria-label="${q.prompt}">
          ${q.options.map((opt, i) => {
            const state = answered === null ? "" : i === q.answer ? "is-correct" : i === answered ? "is-wrong" : "";
            return html`<button type="button" role="radio" class="quiz__option ${state}" data-option="${i}" aria-checked="${String(answered === i)}" ${answered !== null ? "disabled" : ""}>
              <span class="quiz__letter">${String.fromCharCode(65 + i)}</span>${opt}
            </button>`;
          })}
        </div>
        ${answered !== null
          ? html`<div class="quiz__feedback ${answered === q.answer ? "is-correct" : "is-wrong"}" role="status">
              <img src="${answered === q.answer ? MASCOT.face.normal : MASCOT.face.thinking}" alt="" width="44" height="44">
              <div><strong>${answered === q.answer ? t("exam.correct") : t("exam.wrong")}</strong><p>${q.explanation}</p></div>
            </div>
            <div class="btn-row quiz__next"><button type="button" class="btn btn--primary" data-quiz-next autofocus>${index === total - 1 ? t("exam.seeResult") : t("exam.next")} ${icon("chevronRight")}</button></div>`
          : ""}
      </div>`,
    );
    (qs("[data-quiz-next]", container) ?? qs("[data-option]", container))?.focus();
  }

  function drawResult() {
    const pct = Math.round((score / total) * 100);
    const mood = pct >= 75 ? MASCOT.normal : pct >= 50 ? MASCOT.thinking : MASCOT.sad;
    render(
      container,
      html`<div class="quiz card quiz--result">
        <img class="quiz__mascot" src="${mood}" alt="" width="180" height="204">
        <h3>${t("exam.resultTitle", { score, total })}</h3>
        <p class="muted">${pct >= 75 ? t("exam.resultGreat") : pct >= 50 ? t("exam.resultOk") : t("exam.resultLow")}</p>
        <ol class="quiz__review">
          ${exam.questions.map((q, i) => html`<li class="${answers[i] === q.answer ? "is-correct" : "is-wrong"}">
            ${icon(answers[i] === q.answer ? "checkCircle" : "alert")}<span>${q.prompt}</span>
          </li>`)}
        </ol>
        <div class="btn-row" style="justify-content:center">
          <button type="button" class="btn btn--primary" data-quiz-retry>${icon("refresh")} ${t("exam.retry")}</button>
          <button type="button" class="btn btn--outline" data-quiz-exit>${t("exam.back")}</button>
        </div>
      </div>`,
    );
    onFinish?.(score, total);
  }

  container.onclick = (event) => {
    const option = event.target.closest("[data-option]");
    if (option && answered === null) {
      answered = Number(option.dataset.option);
      answers[index] = answered;
      if (answered === exam.questions[index].answer) score++;
      drawQuestion();
    } else if (event.target.closest("[data-quiz-next]")) {
      if (index === total - 1) drawResult();
      else {
        index++;
        answered = null;
        drawQuestion();
      }
    } else if (event.target.closest("[data-quiz-retry]")) {
      index = 0;
      score = 0;
      answered = null;
      answers.length = 0;
      drawQuestion();
    } else if (event.target.closest("[data-quiz-exit]")) {
      container.onclick = null;
      onExit?.();
    }
  };

  drawQuestion();
}
