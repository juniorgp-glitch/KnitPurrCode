/**
 * Layer 2: the teacher's live view as a mirror of the student's screen. Same layout as the
 * student's editor: exercise brief (on the tab the student has open), the block editor in the same
 * view (blocks / code / split), the console with what the student typed and the last output, the
 * knots (errors) and the MichiCode conversation. Updated in real time; can go full screen.
 */
import { t } from "../../i18n/index.js";
import { describeDiagnostic } from "../../editor/diagnostics.js";
import { createBlockEditor } from "../../editor/editor.js";
import { diffLines, getExercise } from "../../services/learning.service.js";
import { isOnline } from "../../services/supervision.service.js";
import { html, qs, render } from "../../utils/dom.js";
import { timeAgo } from "../../utils/text.js";
import { icon } from "../icons.js";
import { LevelBadge, Statement } from "../solve/brief.js";
import { mountMichiPanel } from "../solve/michicode-panel.js";
import { toast } from "../toast.js";
import { UserName } from "../user-name.js";

export function mountStudentScreen(el, data, { title, badge, onHistory }) {
  let wasOnline = null;
  let state = { ...data, screen: data.screen ?? {} };
  let exercise = null;
  let typingTimer = null;
  let editorReady = false;
  // Git-style changes: what the student wrote since the teacher started watching (baseline)
  let baseline = data.code ?? "";
  let latestLines = new Set();

  render(
    el,
    html`<div class="sscreen" data-brief="open" data-tutor="open">
      <div class="sscreen__bar">
        <span class="sscreen__dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="sscreen__who">${icon("eye")} ${t("screen.of")} <strong>${UserName(data.studentName, badge)}</strong></span>
        <span class="sscreen__state" data-state></span>
        <span class="sscreen__typing" data-typing hidden>${t("screen.typing")}</span>
        <span class="sscreen__diff" data-diff title="${t("screen.diffTitle")}"></span>
        <button type="button" class="btn btn--ghost btn--sm sscreen__follow" data-follow hidden>${icon("eye")} ${t("screen.follow")}</button>
        <button type="button" class="btn btn--ghost btn--sm sscreen__reset" data-reset-diff title="${t("screen.diffReset")}">${icon("refresh")}</button>
        <button type="button" class="btn btn--ghost btn--sm sscreen__full" data-full aria-pressed="false">${icon("expand")} <span>${t("screen.full")}</span></button>
      </div>
      <div class="sscreen__header">
        <div><span class="sscreen__eyebrow">${data.exercise.startsWith("project:") ? t("solve.project") : t("solve.challenge")}</span><strong>${title}</strong></div>
        <span data-level></span>
        <span class="sscreen__lang">${t(`langName.${data.lang}`)}</span>
      </div>
      <div class="sscreen__body">
        <aside class="sscreen__brief">
          <div class="sscreen__tabs" data-tabs>
            ${["statement", "results", "history"].map((tab) => html`<span data-tab="${tab}">${t(`solve.tabs.${tab}`)}</span>`)}
          </div>
          <div class="sscreen__brief-content" data-brief-content></div>
        </aside>
        <main class="sscreen__main">
          <div class="sscreen__editor"></div>
          <p class="sscreen__selected" data-selected hidden></p>
          <div class="sscreen__console">
            <div><span class="example__label">${t("solve.terminal")}</span><pre class="io-block console__pre" data-output></pre></div>
          </div>
          <div class="sscreen__problems" data-problems></div>
        </main>
        <aside class="sscreen__tutor"><div data-chat></div></aside>
      </div>
    </div>`,
  );

  const root = qs(".sscreen", el);
  // The mirror follows the student's view (blocks / code / split) until the teacher picks one
  let followView = true;
  let applyingView = false;
  const editor = createBlockEditor(qs(".sscreen__editor", el), {
    lang: data.lang,
    code: data.code,
    readonly: true,
    onView: () => {
      if (applyingView || !editorReady) return;
      followView = false;
      qs("[data-follow]", el).hidden = false;
    },
  });
  editorReady = true;
  const chat = mountMichiPanel(qs("[data-chat]", el), {
    context: null,
    enabled: false,
    readonly: true,
    getState: () => ({ diagnostics: state.diagnostics }),
    getSelection: () => null,
    getCode: () => state.code,
  });
  let messages = [...(data.messages ?? [])];
  chat.setMessages(messages);

  if (!data.exercise.startsWith("project:")) {
    getExercise(data.exercise)
      .then((ex) => {
        exercise = ex;
        render(qs("[data-level]", el), LevelBadge(ex.level));
        paintBrief();
      })
      .catch(() => {});
  }

  function paintBrief() {
    const tab = state.screen.tab ?? "statement";
    el.querySelectorAll("[data-tab]").forEach((s) => s.classList.toggle("is-active", s.dataset.tab === tab));
    const brief = qs("[data-brief-content]", el);
    if (tab === "statement") render(brief, exercise ? Statement(exercise) : html`<p class="muted small">${t("solve.sandboxText")}</p>`);
    else render(brief, html`<p class="muted small">${t(`screen.tab.${tab}`)}</p>`);
  }

  /** Map(line -> "new" | "changed" | "latest") comparing the baseline with the current code */
  function diffMarks() {
    const marks = new Map();
    let added = 0;
    let changed = 0;
    let previousDel = false;
    diffLines(baseline, state.code ?? "").forEach((d) => {
      if (d.type === "del") previousDel = true;
      else if (d.type === "add") {
        const kind = previousDel ? "changed" : "new";
        if (kind === "new") added++;
        else changed++;
        marks.set(d.b, latestLines.has(d.b) ? "latest" : kind);
      } else previousDel = false;
    });
    return { marks, added, changed };
  }

  function paintDiff() {
    const { marks, added, changed } = diffMarks();
    editor.setLineClasses(marks);
    render(
      qs("[data-diff]", el),
      added || changed
        ? html`<span class="sscreen__diff-add">+${added}</span> <span class="sscreen__diff-mod">~${changed}</span>`
        : html`<span class="small">${t("screen.noChanges")}</span>`,
    );
  }

  function paint() {
    const s = state.screen;
    root.dataset.brief = s.brief === "closed" ? "closed" : "open";
    root.dataset.tutor = s.tutor === "open" ? "open" : "closed";
    if (followView && s.view && s.view !== editor.getView()) {
      applyingView = true;
      editor.setView(s.view);
      applyingView = false;
    }
    editor.setDiagnostics(state.diagnostics ?? []);
    qs("[data-output]", el).textContent = state.lastOutput || t("live.noOutput");
    const sel = qs("[data-selected]", el);
    sel.hidden = !state.selected;
    sel.textContent = state.selected ? `${t("editor.selected")}: ${state.selected}` : "";
    const errors = (state.diagnostics ?? []).filter((d) => d.severity === "error");
    render(
      qs("[data-problems]", el),
      state.diagnostics?.length
        ? html`<ul class="diag-list">${state.diagnostics.map((d) => html`<li class="diag diag--${d.severity}"><button type="button" class="diag__line" data-line="${d.line}">${t("solve.line", { line: d.line })}</button> ${describeDiagnostic(d)}</li>`)}</ul>`
        : html`<p class="small text-ok">${t("live.noProblems")}</p>`,
    );
    root.classList.toggle("has-knots", errors.length > 0);
    paintDiff();
    paintState();
    paintBrief();
  }

  function paintState() {
    const online = isOnline({ updatedAt: state.updatedAt });
    // The student left while the teacher was watching: tell them, and offer the versions instead
    const left = wasOnline === true && !online;
    wasOnline = online;
    if (left) {
      toast(t("screen.wentOffline", { name: data.studentName }), { type: "info", duration: 6000 });
      // Like any other student who is not live: straight to their versions
      if (onHistory) {
        clearInterval(tick);
        setTimeout(onHistory, 1200);
      }
    }
    render(
      qs("[data-state]", el),
      online
        ? html`<span class="online-pill"><span class="online-badge__dot"></span>${t("online.label")}</span>`
        : html`<span class="sscreen__offline">${t("screen.offline")}</span>${onHistory ? html` <button type="button" class="btn btn--sm btn--outline sscreen__versions" data-versions>${t("screen.versions")}</button>` : ""}`,
    );
  }
  el.addEventListener("click", (event) => {
    if (event.target.closest("[data-versions]")) onHistory?.();
  });

  qs("[data-problems]", el).addEventListener("click", (event) => {
    const line = event.target.closest("[data-line]");
    if (line) editor.revealLine(Number(line.dataset.line));
  });

  const fullBtn = qs("[data-full]", el);
  function setFull(on) {
    root.classList.toggle("is-full", on);
    document.body.classList.toggle("sscreen-open", on);
    fullBtn.setAttribute("aria-pressed", String(on));
    render(fullBtn, html`${icon(on ? "close" : "expand")} <span>${t(on ? "screen.exitFull" : "screen.full")}</span>`);
  }
  fullBtn.addEventListener("click", () => setFull(!root.classList.contains("is-full")));
  qs("[data-follow]", el).addEventListener("click", (event) => {
    followView = true;
    event.currentTarget.hidden = true;
    paint();
  });
  qs("[data-reset-diff]", el).addEventListener("click", () => {
    baseline = state.code ?? "";
    latestLines = new Set();
    paintDiff();
  });
  const onKey = (event) => {
    if (event.key === "Escape" && root.classList.contains("is-full")) setFull(false);
  };
  window.addEventListener("keydown", onKey);
  const tick = setInterval(paintState, 5000);

  paint();

  return {
    update(row) {
      const codeChanged = row.code !== state.code;
      if (codeChanged) {
        // Lines just written by the student in this update (they pulse)
        latestLines = new Set(diffLines(state.code ?? "", row.code ?? "").filter((d) => d.type === "add").map((d) => d.b));
      }
      state = {
        ...state,
        code: row.code,
        diagnostics: row.diagnostics ?? [],
        lastOutput: row.last_output ?? state.lastOutput,
        selected: row.selected ?? state.selected,
        screen: row.screen ?? state.screen,
        status: row.status,
        updatedAt: row.updated_at,
      };
      if (codeChanged) {
        editor.setCode(row.code);
        const typing = qs("[data-typing]", el);
        typing.hidden = false;
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => (typing.hidden = true), 2500);
      }
      paint();
    },
    addMessage(m) {
      messages = [...messages, m];
      chat.setMessages(messages);
    },
    destroy() {
      clearInterval(tick);
      clearTimeout(typingTimer);
      window.removeEventListener("keydown", onKey);
      setFull(false);
    },
  };
}
