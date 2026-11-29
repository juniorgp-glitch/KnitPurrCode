/**
 * Layer 2: step-by-step debugger for the solution editor.
 *
 * The server runs the program once with tracing (every statement: line, call stack, variables,
 * output so far). Here we walk that trace like a desktop debugger:
 *   F5 start / continue to the next breakpoint · F10 step over · F11 step into · Shift+F11 step out
 *   Ctrl+Shift+F5 restart · Shift+F5 stop · F9 toggle a breakpoint (code line or selected block)
 * The line about to run is highlighted in the code (yellow arrow) and in the blocks.
 */
import * as learningApi from "../../api/learning.api.js";
import { t } from "../../i18n/index.js";
import { describeRuntime } from "../../editor/diagnostics.js";
import { errorMessage } from "../../services/auth.service.js";
import { html, qs, render } from "../../utils/dom.js";
import { icon } from "../icons.js";
import { InlineLoader } from "../yarn-loader.js";

const KEYS = [
  ["continue", "F5"],
  ["over", "F10"],
  ["into", "F11"],
  ["out", "⇧F11"],
  ["restart", "Ctrl+⇧F5"],
  ["stop", "⇧F5"],
];
const GLYPH = { continue: "▶", over: "↷", into: "↓", out: "↑", restart: "⟲", stop: "■" };

export function createDebugger(container, { editor, getStdin, getExercise, getLang, onState }) {
  let session = null; // { trace, output, error, i, finished }

  const active = () => Boolean(session);

  function stop() {
    session = null;
    editor.setExecLine(0);
    container.hidden = true;
    render(container, "");
    onState?.(false);
  }

  async function start() {
    container.hidden = false;
    onState?.(true);
    render(container, InlineLoader(t("debug.preparing")));
    let result;
    try {
      result = await learningApi.debugRun({ exercise: getExercise(), lang: getLang(), code: editor.getCode(), stdin: getStdin() });
    } catch (error) {
      render(container, html`<div class="dbg"><p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>${Toolbar(false)}</div>`);
      return;
    }
    if (!result.compile.ok) {
      editor.setDiagnostics(result.compile.diagnostics);
      render(container, html`<div class="dbg"><p class="form-alert form-alert--error is-visible">${t("debug.knots")}</p>${Toolbar(false)}</div>`);
      return;
    }
    session = { ...result.debug, i: -1, finished: false, previous: null };
    if (!session.trace.length) return finish();
    // Start: stop at the first breakpoint, or at the first line if there is none
    const bps = new Set(editor.breakpoints());
    const first = bps.size ? session.trace.findIndex((s) => bps.has(s.line)) : 0;
    goTo(first === -1 ? 0 : first);
    if (first === -1) finish();
  }

  function goTo(index) {
    if (!session) return;
    if (index < 0 || index >= session.trace.length) return finish();
    session.previous = session.i >= 0 ? session.trace[session.i] : null;
    session.i = index;
    session.finished = false;
    editor.setExecLine(session.trace[index].line);
    paint();
  }

  function finish() {
    if (!session) return;
    session.previous = session.i >= 0 ? session.trace[session.i] : null;
    session.finished = true;
    editor.setExecLine(session.error?.line ?? 0);
    paint();
  }

  function find(from, test) {
    for (let j = from; j < session.trace.length; j++) if (test(session.trace[j])) return j;
    return -1;
  }

  function command(cmd) {
    if (cmd === "stop") return stop();
    if (cmd === "restart" || !session) return start();
    if (session.finished) return cmd === "continue" ? start() : undefined;
    const cur = session.trace[session.i];
    const bps = new Set(editor.breakpoints());
    let next = -1;
    if (cmd === "into") next = session.i + 1;
    else if (cmd === "over") next = find(session.i + 1, (s) => s.depth <= cur.depth);
    else if (cmd === "out") next = find(session.i + 1, (s) => s.depth < cur.depth);
    else if (cmd === "continue") next = find(session.i + 1, (s) => bps.has(s.line));
    if (next === -1) return finish();
    return goTo(next);
  }

  const Toolbar = (running) => html`<div class="dbg__toolbar" role="toolbar" aria-label="${t("debug.toolbar")}">
    <span class="dbg__badge">${icon("bug")} ${t("debug.title")}</span>
    ${KEYS.map(([cmd, key]) => html`<button type="button" class="dbg__btn dbg__btn--${cmd}" data-dbg="${cmd}" ${!running && !["restart", "stop"].includes(cmd) ? "disabled" : ""} title="${t(`debug.cmd.${cmd}`)} (${key})" aria-label="${t(`debug.cmd.${cmd}`)} (${key})"><span aria-hidden="true">${GLYPH[cmd]}</span><kbd>${key}</kbd></button>`)}
  </div>`;

  function VarRows(list, prev) {
    if (!list.length) return html`<p class="small muted">${t("debug.none")}</p>`;
    const before = new Map((prev ?? []).map((v) => [v.name, v.value]));
    return html`<table class="dbg__vars"><tbody>${list.map((v) => {
      const changed = prev && before.get(v.name) !== v.value;
      return html`<tr class="${changed ? "is-changed" : ""}"><td class="dbg__name">${v.name}</td><td class="dbg__type">${v.type}</td><td class="dbg__value">${v.value}</td></tr>`;
    })}</tbody></table>`;
  }

  function paint() {
    const s = session;
    const snap = s.trace[s.i] ?? s.trace[s.trace.length - 1];
    const prev = s.previous && s.previous.depth === snap?.depth ? s.previous : null;
    const out = s.finished ? s.output : s.output.slice(0, snap?.out ?? 0);
    render(
      container,
      html`<div class="dbg">
        ${Toolbar(!s.finished)}
        <p class="dbg__status ${s.finished ? (s.error ? "is-error" : "is-done") : ""}">
          ${s.finished
            ? s.error
              ? html`${icon("bug")} ${t("debug.crashed", { line: s.error.line })} ${describeRuntime(s.error)}`
              : t("debug.finished", { code: s.exitCode ?? 0 })
            : html`${t("debug.paused", { line: snap.line, n: s.i + 1, total: s.trace.length })}`}
          ${s.truncated ? html` · <span class="small">${t("debug.truncated")}</span>` : ""}
        </p>
        <div class="dbg__grid">
          <section class="dbg__panel"><h4>${t("debug.locals")}</h4>${snap ? VarRows(snap.locals, prev?.locals) : ""}</section>
          <section class="dbg__panel"><h4>${t("debug.globals")}</h4>${snap ? VarRows(snap.globals, s.previous?.globals) : ""}</section>
          <section class="dbg__panel"><h4>${t("debug.stack")}</h4>
            <ol class="dbg__stack">${(snap?.stack ?? []).slice().reverse().map((f, k) => html`<li class="${k === 0 ? "is-top" : ""}"><code>${f.name}()</code>${k === 0 && !s.finished ? html` <span class="small muted">${t("solve.line", { line: snap.line })}</span>` : f.line ? html` <span class="small muted">${t("debug.calledAt", { line: f.line })}</span>` : ""}</li>`)}</ol>
          </section>
          <section class="dbg__panel"><h4>${t("debug.output")}</h4><pre class="io-block dbg__out">${out || t("solve.emptyOutput")}</pre></section>
          <section class="dbg__panel"><h4>${t("debug.breakpoints")}</h4>${editor.breakpoints().length
            ? html`<ul class="dbg__bps">${editor.breakpoints().sort((a, b) => a - b).map((line) => html`<li><span class="dbg__dot"></span>${t("solve.line", { line })}</li>`)}</ul>`
            : html`<p class="small muted">${t("debug.noBreakpoints")}</p>`}</section>
        </div>
      </div>`,
    );
  }

  container.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-dbg]");
    if (btn) command(btn.dataset.dbg);
  });

  // Keyboard shortcuts (like desktop IDEs)
  window.addEventListener("keydown", (event) => {
    if (!container.isConnected) return;
    const k = event.key;
    let cmd = null;
    if (k === "F9") {
      event.preventDefault();
      editor.toggleBreakpointHere();
      if (session) paint();
      return;
    }
    if (k === "F5" && event.shiftKey && (event.ctrlKey || event.metaKey)) cmd = "restart";
    else if (k === "F5" && event.shiftKey) cmd = active() ? "stop" : null;
    else if (k === "F5") cmd = "continue";
    else if (k === "F10") cmd = active() ? "over" : null;
    else if (k === "F11" && event.shiftKey) cmd = active() ? "out" : null;
    else if (k === "F11") cmd = active() ? "into" : null;
    if (!cmd) return;
    event.preventDefault();
    command(cmd);
  });

  return { start, stop, active, refresh: () => session && paint() };
}
