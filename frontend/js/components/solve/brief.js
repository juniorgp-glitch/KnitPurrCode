/**
 * Layer 2: left panel of the solve page — statement (objectives, evaluation criteria, examples),
 * last results and the student's version history (compare any two Submit versions).
 */
import { t } from "../../i18n/index.js";
import { describeDiagnostic, describeRuntime } from "../../editor/diagnostics.js";
import { diffLines, levelKey, levelLabel } from "../../services/learning.service.js";
import { html, raw } from "../../utils/dom.js";
import { formatDateTime } from "../../utils/text.js";
import { icon } from "../icons.js";

export function LevelBadge(level) {
  return html`<span class="level-badge level-badge--${levelKey(level)}">${levelLabel(level)}</span>`;
}

const pre = (text) => html`<pre class="io-block">${text === "" ? t("solve.emptyOutput") : text}</pre>`;

export function Statement(ex, { sandbox = false } = {}) {
  if (sandbox) {
    return html`<div class="brief-section"><h2 class="h4">${t("solve.sandboxTitle")}</h2><p class="muted">${t("solve.sandboxText")}</p></div>`;
  }
  const criteria = [
    t("solve.criteria.compile"),
    t("solve.criteria.tests", { visible: ex.examples.length, hidden: ex.hiddenTests }),
    ...ex.requirements.map((r) => r.label),
    t("solve.criteria.runtime"),
  ];
  return html`
    <div class="brief-section">
      <div class="brief-meta">${LevelBadge(ex.level)}<span class="badge badge--plain">${ex.lang === "cpp" ? "C++" : "C"}</span><span class="badge badge--plain">${icon("clock")} ${t("content.minutes", { count: ex.minutes })}</span></div>
      <p class="brief-statement">${ex.statement}</p>
    </div>
    <div class="brief-section">
      <h3 class="h5">${icon("target")} ${t("solve.objectives")}</h3>
      <ul class="brief-list">${ex.objectives.map((o) => html`<li>${o}</li>`)}</ul>
    </div>
    <div class="brief-section">
      <h3 class="h5">${icon("checkCircle")} ${t("solve.criteriaTitle")}</h3>
      <ul class="brief-list brief-list--check">${criteria.map((c) => html`<li>${c}</li>`)}</ul>
    </div>
    <div class="brief-section">
      <h3 class="h5">${icon("terminal")} ${t("solve.examples")}</h3>
      ${ex.examples.map(
        (e, i) => html`<div class="example">
          <div><span class="example__label">${t("solve.input")} ${i + 1}</span>${pre(e.stdin)}</div>
          <div><span class="example__label">${t("solve.expectedOutput")}</span>${pre(e.stdout)}</div>
          <button type="button" class="btn btn--ghost btn--sm" data-use-input="${i}">${icon("play")} ${t("solve.useInput")}</button>
        </div>`,
      )}
      <p class="small muted">${t("solve.hiddenNote", { count: ex.hiddenTests })}</p>
    </div>
    <div class="brief-section brief-section--hint">
      ${icon("lightbulb")}<p class="small">${t("solve.hintNote", { count: ex.hintCount })}</p>
    </div>`;
}

function DiagnosticList(list) {
  if (!list?.length) return "";
  return html`<ul class="diag-list">${list.map(
    (d) => html`<li class="diag diag--${d.severity}"><button type="button" class="diag__line" data-line="${d.line}">${t("solve.line", { line: d.line })}</button> ${describeDiagnostic(d)}</li>`,
  )}</ul>`;
}

export function Results(result) {
  if (!result) return html`<div class="brief-empty">${icon("clipboard")}<p>${t("solve.noResults")}</p></div>`;
  const tests = result.tests ?? [];
  return html`
    <div class="result-head result-head--${result.passed ? "ok" : "bad"}">
      <strong>${result.passed ? t("solve.passed") : t("solve.notPassed")}</strong>
      <span>${t("solve.score", { score: result.score })}${result.version ? ` · ${t("solve.version", { n: result.version })}` : ""}</span>
    </div>
    <div class="brief-section">
      <h3 class="h5">${t("solve.compilation")}</h3>
      <p class="${result.compile.ok ? "text-ok" : "text-bad"}">${result.compile.ok ? t("solve.compileOk") : t("solve.compileFail")}</p>
      ${DiagnosticList(result.compile.diagnostics)}
    </div>
    ${tests.length
      ? html`<div class="brief-section">
          <h3 class="h5">${t("solve.tests")} (${tests.filter((x) => x.passed).length}/${tests.length})</h3>
          <ul class="test-list">${tests.map(
            (x, i) => html`<li class="test test--${x.passed ? "ok" : "bad"}">
              <span class="test__icon" aria-hidden="true">${x.passed ? "✓" : "✗"}</span>
              <div class="test__body">
                <strong>${x.hidden ? t("solve.hiddenTest", { n: i + 1 }) : t("solve.test", { n: i + 1 })}</strong>
                ${x.error ? html`<p class="text-bad small">${describeRuntime(x.error)}</p>` : ""}
                ${!x.hidden && !x.passed
                  ? html`<details><summary>${t("solve.seeDetails")}</summary>
                      <span class="example__label">${t("solve.input")}</span>${pre(x.stdin)}
                      <span class="example__label">${t("solve.expectedOutput")}</span>${pre(x.expected)}
                      <span class="example__label">${t("solve.yourOutput")}</span>${pre(x.got)}
                    </details>`
                  : ""}
              </div>
            </li>`,
          )}</ul>
        </div>`
      : ""}
    ${result.requirements?.length
      ? html`<div class="brief-section">
          <h3 class="h5">${t("solve.requirements")}</h3>
          <ul class="test-list">${result.requirements.map(
            (r) => html`<li class="test test--${r.passed ? "ok" : "bad"}"><span class="test__icon" aria-hidden="true">${r.passed ? "✓" : "✗"}</span><div class="test__body">${r.label ?? r.id}</div></li>`,
          )}</ul>
        </div>`
      : ""}`;
}

export function HistoryList(items, selected) {
  if (!items.length) return html`<div class="brief-empty">${icon("history")}<p>${t("solve.noHistory")}</p></div>`;
  return html`<p class="small muted">${t("solve.historyHelp")}</p>
    <ul class="history-list">${items.map(
      (s) => html`<li class="history-item ${selected.includes(s.id) ? "is-selected" : ""}">
        <label class="history-item__pick"><input type="checkbox" data-pick="${s.id}" ${selected.includes(s.id) ? "checked" : ""} aria-label="${t("solve.compareThis", { n: s.version })}"></label>
        <button type="button" class="history-item__main" data-version="${s.id}">
          <strong>${t("solve.version", { n: s.version })}</strong>
          <span class="small muted">${formatDateTime(s.createdAt)}</span>
        </button>
        <span class="badge ${s.passed ? "badge--ok" : s.compileOk ? "badge--warn" : "badge--danger"}">${s.passed ? t("solve.passedShort") : s.compileOk ? `${s.score}%` : t("solve.compileFailShort")}</span>
      </li>`,
    )}</ul>`;
}

/** Side-by-side style unified diff of two versions. */
export function DiffView(older, newer) {
  const rows = diffLines(older.code, newer.code);
  const added = rows.filter((r) => r.type === "add").length;
  const removed = rows.filter((r) => r.type === "del").length;
  return html`<div class="diff">
    <div class="diff__head">
      <strong>${t("solve.version", { n: older.version })} → ${t("solve.version", { n: newer.version })}</strong>
      <span class="diff__stats"><span class="text-ok">+${added}</span> <span class="text-bad">−${removed}</span></span>
    </div>
    <div class="diff__body" role="table" aria-label="${t("solve.diffAria")}">${rows.map(
      (r) => html`<div class="diff__row diff__row--${r.type}" role="row"><span class="diff__num" role="cell">${r.a ?? ""}</span><span class="diff__num" role="cell">${r.b ?? ""}</span><span class="diff__sign" role="cell">${r.type === "add" ? "+" : r.type === "del" ? "−" : " "}</span><code role="cell">${r.text || raw("&nbsp;")}</code></div>`,
    )}</div>
    <div class="diff__summary">
      <div>${t("solve.version", { n: older.version })}: ${older.passed ? t("solve.passedShort") : t("solve.score", { score: older.score })} · ${t("solve.errorsCount", { count: older.diagnostics.filter((d) => d.severity === "error").length })}</div>
      <div>${t("solve.version", { n: newer.version })}: ${newer.passed ? t("solve.passedShort") : t("solve.score", { score: newer.score })} · ${t("solve.errorsCount", { count: newer.diagnostics.filter((d) => d.severity === "error").length })}</div>
    </div>
  </div>`;
}
