/**
 * Block editor with real two-way sync between blocks and code.
 *
 *  - Blocks are rendered from the AST (BlockDocument). Editing a block regenerates the code.
 *  - Editing the code re-parses it (debounced). Valid code replaces the AST; invalid code keeps
 *    the last valid blocks and shows the syntax error on its line. Nothing typed is ever lost:
 *    while the code is the source of truth, getCode() returns exactly the text you typed.
 *  - Views: blocks, code, or both side by side (split, on wide screens).
 *  - Free board: blocks dragged from the palette land loose where they are dropped and join the
 *    program only when tied to it with a yarn thread (drag from the piece's knot to a block).
 */
import { icon } from "../components/icons.js";
import { t } from "../i18n/index.js";
import { local } from "../utils/storage.js";
import { html, qs, qsa, raw, render } from "../utils/dom.js";
import { paletteFor, typesFor } from "./blocks/catalog.js";
import { enableDragAndDrop } from "./blocks/dnd.js";
import { enableYarnBoard } from "./blocks/yarn-board.js";
import { BlockDocument, cloneWithIds, isExpression, slot } from "./blocks/model.js";
import { PaletteItem, Program, Statement } from "./blocks/render.js";
import { createCodeView } from "./code-view.js";
import { generate } from "./lang/codegen.js";
import { generateDynamic } from "./lang/codegen-dyn.js";
import { parseCode } from "../api/learning.api.js";
import { LangError, parseExpression, parseProgram, parseStatements } from "./lang/parser.js";
import { describeDiagnostic } from "./diagnostics.js";

const VIEW_KEY = "kpc.editor-view";
const ZOOM_KEY = "kpc.editor-zoom";
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;

/** Magnifying glass with a + or − inside (zoom buttons). */
function ZoomIcon(sign) {
  return raw(`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path d="M7.5 10.5h6"/>${sign === "+" ? `<path d="M10.5 7.5v6"/>` : ""}</svg>`);
}

export function syntaxErrorMessage(error) {
  return describeDiagnostic({ code: `syntax_${error.code}`, line: error.line, params: error.params ?? {} });
}

export function createBlockEditor(container, { lang = "c", code = "", readonly = false, onChange, onSelect, onRun, onView, onBreakpoints } = {}) {
  // Python and JavaScript are parsed on the server (only parsed, never executed there)
  const DYN = lang === "py" || lang === "js";
  const gen = (program) => (DYN ? generateDynamic(program, lang) : generate(program));
  let program;
  let initialError = null;
  if (DYN) program = { type: "program", body: [] };
  else {
    try {
      program = parseProgram(code);
    } catch (error) {
      program = { type: "program", body: [] };
      initialError = error;
    }
  }
  const doc = new BlockDocument(program);
  doc.dynamic = DYN;
  const state = {
    view: readonly ? "blocks" : local.get(VIEW_KEY) ?? "blocks",
    codeText: code,
    codeIsSource: true, // the text in the code view is exactly what the user typed
    syntaxError: initialError,
    selected: null,
    errors: new Map(),
    warnings: new Map(),
    diagnostics: [],
    lineToNode: new Map(),
    readonly,
    paletteFilter: "",
    openCategory: "data",
    loose: [], // blocks placed on the board but not tied to the program yet: [{ id, x, y, nodes }]
    breakpoints: new Set(), // debugger: code lines with a breakpoint
    execLine: 0, // debugger: line about to run
    highlight: null,
    programPos: { x: 112, y: 24 },
  };

  render(
    container,
    html`<div class="kbe ${readonly ? "is-readonly" : ""}" data-view="${state.view}">
      <div class="kbe__toolbar">
        <div class="kbe__views" role="tablist" aria-label="${t("editor.views")}">
          <button type="button" role="tab" data-view-btn="blocks">${icon("grid")} ${t("editor.view.blocks")}</button>
          <button type="button" role="tab" data-view-btn="code">${icon("code")} ${t("editor.view.code")}</button>
          <button type="button" role="tab" data-view-btn="split" class="kbe__split-btn">${icon("columns")} ${t("editor.view.split")}</button>
        </div>
        <span class="kbe__lang">${t(`langName.${lang}`)}</span>
        <div class="kbe__actions">
          ${readonly
            ? ""
            : html`<button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="undo" title="${t("editor.undo")}" aria-label="${t("editor.undo")}">${icon("undo")}</button>
              <button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="redo" title="${t("editor.redo")}" aria-label="${t("editor.redo")}">${icon("redo")}</button>`}
        </div>
      </div>
      <div class="kbe__selection" hidden></div>
      <div class="kbe__banner" role="status" hidden></div>
      <div class="kbe__body">
        ${readonly
          ? ""
          : html`<aside class="kbe__palette" aria-label="${t("editor.palette")}">
              <label class="sr-only" for="kbe-search">${t("editor.search")}</label>
              <input class="input kbe__search" id="kbe-search" type="search" placeholder="${t("editor.search")}" autocomplete="off">
              <div class="kbe__palette-list"></div>
              <p class="kbe__trash-hint">${icon("trash")} ${t("editor.trashHint")}</p>
            </aside>`}
        <div class="kbe__canvas-wrap">
          <div class="kbe__canvas" tabindex="-1" aria-label="${t("editor.canvas")}"></div>
          <div class="kbe__zoom" role="group" aria-label="${t("editor.zoom.label")}">
            <button type="button" class="kbe__zoom-btn" data-zoom="out" title="${t("editor.zoom.out")}" aria-label="${t("editor.zoom.out")}">${ZoomIcon("-")}</button>
            <button type="button" class="kbe__zoom-level" data-zoom="reset" title="${t("editor.zoom.reset")}">100%</button>
            <button type="button" class="kbe__zoom-btn" data-zoom="in" title="${t("editor.zoom.in")}" aria-label="${t("editor.zoom.in")}">${ZoomIcon("+")}</button>
          </div>
        </div>
        <div class="kbe__code"></div>
      </div>
    </div>`,
  );

  const root = qs(".kbe", container);
  const canvas = qs(".kbe__canvas", root);
  const paletteEl = qs(".kbe__palette", root);
  const banner = qs(".kbe__banner", root);
  const selectionBar = qs(".kbe__selection", root);
  const codeView = createCodeView(qs(".kbe__code", root), { label: t("editor.codeLabel"), lang, readonly, onInput: onCodeInput, onGutterClick: (line) => toggleBreakpoint(line) });
  codeView.setValue(code);

  // ── rendering ──
  function ctx() {
    const bps = new Set([...state.breakpoints].map((line) => nodeAtLine(line)).filter(Boolean));
    return { lang, readonly: state.readonly, errors: state.errors, warnings: state.warnings, selected: state.selected, highlight: state.highlight, breakpoints: bps };
  }

  function renderCanvas() {
    const active = document.activeElement;
    const focusKey = active && canvas.contains(active) && active.dataset.id ? { id: active.dataset.id, field: active.dataset.field, pos: active.selectionStart } : null;
    const scroll = canvas.scrollTop;
    const scrollX = canvas.scrollLeft;
    const looseCtx = { ...ctx(), readonly: true, errors: null, warnings: null, selected: null };
    const { x, y } = state.programPos;
    const height = Math.max(0, ...state.loose.map((p) => p.y + 260));
    render(
      canvas,
      html`<div class="kb-board" style="min-height:${height}px">
        ${state.loose.length ? html`<p class="kb-loose-note" role="status">${icon("link")} ${t("editor.yarn.looseNote", { count: state.loose.length })}</p>` : ""}
        <div class="kb-program" style="left:${x}px;top:${y}px">
          ${PlayingCat()}
          <button type="button" class="kb-spool" data-spool title="${t("editor.yarn.spool")}" aria-label="${t("editor.yarn.spool")}"><span aria-hidden="true"></span></button>
          ${Program(doc.program, ctx())}
        </div>
        ${state.loose.map(
          (p) => html`<div class="kb-loose" data-loose="${p.id}" style="left:${p.x}px;top:${p.y}px" title="${t("editor.yarn.loose")}">
            <button type="button" class="kb-knot" data-knot="${p.id}" title="${t("editor.yarn.knot")}" aria-label="${t("editor.yarn.knot")}"><span aria-hidden="true"></span></button>
            <div class="kb-loose__blocks">${p.nodes.map((n) => Statement(n, looseCtx))}</div>
            <button type="button" class="kb-loose__del" data-loose-del="${p.id}" title="${t("editor.delete")}" aria-label="${t("editor.delete")}">${icon("close")}</button>
          </div>`,
        )}
        <svg class="kb-threads" aria-hidden="true"></svg>
      </div>`,
    );
    canvas.scrollTop = scroll;
    canvas.scrollLeft = scrollX;
    if (focusKey) {
      const el = qs(`[data-id="${focusKey.id}"][data-field="${focusKey.field}"]`, canvas);
      if (el) {
        el.focus();
        if (focusKey.pos != null && el.setSelectionRange) el.setSelectionRange(focusKey.pos, focusKey.pos);
      }
    }
    renderSelectionBar();
  }

  function renderPalette() {
    if (!paletteEl) return;
    const list = qs(".kbe__palette-list", paletteEl);
    const filter = state.paletteFilter.trim().toLowerCase();
    render(
      list,
      paletteFor(lang).map((cat) => {
        const items = cat.items.filter((item) => !filter || t(`editor.blocks.${item.tip ?? item.id}`, { op: item.op ?? "" }).toLowerCase().includes(filter) || item.id.toLowerCase().includes(filter));
        if (!items.length) return "";
        const open = filter || state.openCategory === cat.id;
        return html`<section class="kbe__cat" data-cat="${cat.id}" style="--cat:${cat.color}">
          <button type="button" class="kbe__cat-head" data-toggle-cat="${cat.id}" aria-expanded="${String(Boolean(open))}"><span class="kbe__cat-dot"></span>${t(`editor.cat.${cat.id}`)}<span class="kbe__cat-count">${items.length}</span></button>
          <div class="kbe__cat-items" ${open ? "" : "hidden"}>${items.map((item) => PaletteItem(item, paletteTemplate(item), { ...ctx(), paletteEditable: true }))}</div>
        </section>`;
      }),
    );
  }

  function setView(view) {
    state.view = view;
    root.dataset.view = view;
    qsa("[data-view-btn]", root).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.viewBtn === view)));
    if (!state.readonly) local.set(VIEW_KEY, view);
    onView?.(view);
  }

  function showBanner(message, tone = "error") {
    banner.hidden = !message;
    banner.className = `kbe__banner kbe__banner--${tone}`;
    banner.textContent = message ?? "";
  }

  // ── code generation & sync ──
  let generated = gen(doc.program);

  function currentCode() {
    return state.codeIsSource ? state.codeText : generated.code;
  }

  function rebuildLineMap() {
    state.lineToNode = new Map();
    if (state.codeIsSource) {
      // Nodes parsed from the text carry their own line numbers
      doc.index.forEach(({ node }) => {
        if (node.line && !isExpression(node) && !state.lineToNode.has(node.line)) state.lineToNode.set(node.line, node.id);
      });
    } else {
      Object.entries(generated.lineMap).forEach(([id, line]) => {
        if (!state.lineToNode.has(line)) state.lineToNode.set(line, id);
      });
    }
  }

  let changeTimer = null;
  function notifyChange() {
    clearTimeout(changeTimer);
    changeTimer = setTimeout(() => onChange?.(api.getCode()), 250);
  }

  function blocksChanged({ rerender = true } = {}) {
    generated = gen(doc.program);
    if (state.syncingFromCode) return; // the typed code stays as the source of truth
    state.codeIsSource = false;
    state.codeText = generated.code;
    state.syntaxError = null;
    showBanner(null);
    if (!codeView.hasFocus()) codeView.setValue(generated.code);
    rebuildLineMap();
    applyMarks();
    if (rerender) renderCanvas();
    notifyChange();
  }

  doc.onChange((kind) => blocksChanged({ rerender: kind !== "field" }));

  let parseTimer = null;
  function onCodeInput(text) {
    state.codeText = text;
    state.codeIsSource = true;
    clearTimeout(parseTimer);
    parseTimer = setTimeout(() => syncFromCode(), 450);
    notifyChange();
  }

  let remoteSeq = 0;
  async function remoteSync() {
    const seq = ++remoteSeq;
    let result;
    try {
      result = await parseCode(state.codeText, lang);
    } catch {
      return;
    }
    if (seq !== remoteSeq) return; // a newer edit is on its way
    if (result.ok) {
      state.syntaxError = null;
      state.syncingFromCode = true;
      try {
        doc.replaceProgram(result.program, { record: true });
      } finally {
        state.syncingFromCode = false;
      }
      state.codeIsSource = true;
      showBanner(null);
    } else {
      const d = result.diagnostics[0] ?? { line: 1, params: {} };
      state.syntaxError = { code: "dynamic", line: d.line, params: d.params };
      showBanner(t("editor.syntaxBanner", { line: d.line, message: syntaxErrorMessage(state.syntaxError) }));
    }
    rebuildLineMap();
    applyMarks();
    renderCanvas();
  }

  function syncFromCode() {
    if (DYN) {
      remoteSync();
      return;
    }
    try {
      const parsed = parseProgram(state.codeText);
      state.syntaxError = null;
      state.syncingFromCode = true;
      try {
        doc.replaceProgram(parsed, { record: true });
      } finally {
        state.syncingFromCode = false;
      }
      state.codeIsSource = true;
      showBanner(null);
      notifyChange();
    } catch (error) {
      if (!(error instanceof LangError)) throw error;
      state.syntaxError = error;
      // (Python / JavaScript errors arrive from remoteSync)
      showBanner(t("editor.syntaxBanner", { line: error.line, message: syntaxErrorMessage(error) }));
    }
    rebuildLineMap();
    applyMarks();
    renderCanvas();
  }

  // ── diagnostics (from the server compiler or the local parser) ──
  function applyMarks() {
    const marks = state.diagnostics.map((d) => ({ line: d.line, severity: d.severity, message: describeDiagnostic(d) }));
    if (state.syntaxError) marks.push({ line: state.syntaxError.line, severity: "error", message: syntaxErrorMessage(state.syntaxError) });
    codeView.setMarks(marks);
    state.errors = new Map();
    state.warnings = new Map();
    state.diagnostics.forEach((d) => {
      const id = nodeAtLine(d.line);
      if (!id) return;
      const target = d.severity === "error" ? state.errors : state.warnings;
      if (!target.has(id)) target.set(id, describeDiagnostic(d));
    });
  }

  function nodeAtLine(line) {
    if (state.lineToNode.has(line)) return state.lineToNode.get(line);
    let best = null;
    state.lineToNode.forEach((id, l) => {
      if (l <= line && (best === null || l > best[0])) best = [l, id];
    });
    return best?.[1] ?? null;
  }

  // ── debugger: breakpoints and the line about to run ──
  function lineOfNode(id) {
    for (const [line, nodeId] of state.lineToNode) if (nodeId === id) return line;
    return 0;
  }
  function toggleBreakpoint(line) {
    if (!line) return;
    if (state.breakpoints.has(line)) state.breakpoints.delete(line);
    else state.breakpoints.add(line);
    codeView.setBreakpoints(state.breakpoints);
    renderCanvas();
    onBreakpoints?.([...state.breakpoints]);
  }
  function setExecLine(line) {
    state.execLine = line || 0;
    state.highlight = line ? nodeAtLine(line) : null;
    codeView.setExecLine(state.execLine);
    renderCanvas();
    if (state.highlight) qs(`[data-id="${state.highlight}"]`, canvas)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // ── selection ──
  function select(id) {
    state.selected = id;
    qsa(".is-selected", canvas).forEach((el) => el.classList.remove("is-selected"));
    if (id) qs(`[data-id="${id}"].kb, [data-id="${id}"].kb-lit`, canvas)?.classList.add("is-selected");
    renderSelectionBar();
    onSelect?.(id ? describeSelection(id) : null);
  }

  function describeSelection(id) {
    const node = doc.get(id);
    if (!node) return null;
    const entry = doc.entry(id);
    return { id, node, parentType: entry?.parent?.type, code: snippetOf(node), error: state.errors.get(id) ?? state.warnings.get(id) ?? null };
  }

  function snippetOf(node) {
    try {
      if (isExpression(node)) return gen({ type: "program", body: [{ type: "exprstmt", expr: node }] }).code.trim().replace(/;$/, "");
      return gen({ type: "program", body: [node] }).code.trim();
    } catch {
      return "";
    }
  }

  function renderSelectionBar() {
    const node = state.selected ? doc.get(state.selected) : null;
    if (!node || state.readonly || isExpression(node)) {
      selectionBar.hidden = true;
      return;
    }
    selectionBar.hidden = false;
    render(
      selectionBar,
      html`<span class="kbe__sel-label">${t("editor.selected")}: <code>${snippetOf(node).split("\n")[0].slice(0, 48)}</code></span>
      <span class="kbe__sel-actions">
        <button type="button" class="btn btn--ghost btn--sm" data-cmd="up" title="${t("editor.moveUp")}" aria-label="${t("editor.moveUp")}">${icon("arrowUp")}</button>
        <button type="button" class="btn btn--ghost btn--sm" data-cmd="down" title="${t("editor.moveDown")}" aria-label="${t("editor.moveDown")}">${icon("arrowDown")}</button>
        <button type="button" class="btn btn--ghost btn--sm" data-cmd="duplicate" title="${t("editor.duplicate")}" aria-label="${t("editor.duplicate")}">${icon("copy")}</button>
        <button type="button" class="btn btn--ghost btn--sm" data-cmd="delete" title="${t("editor.delete")}" aria-label="${t("editor.delete")}">${icon("trash")}</button>
      </span>`,
    );
  }

  // ── commands ──
  function moveSelected(delta) {
    const entry = doc.entry(state.selected);
    if (!entry?.parent || entry.index == null) return;
    const list = entry.parent[entry.key];
    const to = entry.index + delta;
    if (to < 0 || to >= list.length) return;
    doc.change(() => {
      list.splice(entry.index, 1);
      list.splice(to, 0, entry.node);
    });
  }

  function duplicateSelected() {
    const entry = doc.entry(state.selected);
    if (!entry?.parent || entry.index == null || isExpression(entry.node)) return;
    const copy = cloneWithIds(entry.node);
    doc.change(() => entry.parent[entry.key].splice(entry.index + 1, 0, copy));
    select(copy.id);
  }

  function deleteSelected() {
    if (!state.selected) return;
    const id = state.selected;
    state.selected = null;
    doc.remove(id);
    onSelect?.(null);
  }

  function runCommand(cmd) {
    if (cmd === "undo") doc.undo();
    else if (cmd === "redo") doc.redo();
    else if (cmd === "up") moveSelected(-1);
    else if (cmd === "down") moveSelected(1);
    else if (cmd === "duplicate") duplicateSelected();
    else if (cmd === "delete") deleteSelected();
  }

  // ── structural actions (+ / × buttons) ──
  function action(btn) {
    const node = doc.get(btn.dataset.id);
    if (!node) return;
    const index = Number(btn.dataset.index);
    const key = btn.dataset.key;
    doc.change(() => {
      switch (btn.dataset.action) {
        case "add-elseif":
          node.branches.push({ type: "branch", id: crypto.randomUUID(), cond: slot(), body: [] });
          break;
        case "add-else":
          node.orelse = [];
          break;
        case "remove-else":
          node.orelse = null;
          break;
        case "remove-branch":
          node.branches.splice(index, 1);
          break;
        case "add-param":
          node.params.push({ type: "param", id: crypto.randomUUID(), vtype: DYN ? "auto" : "int", name: nextName(node.params.map((p) => p.name), "p"), ref: false, array: false, const: false });
          break;
        case "remove-param":
          node.params.splice(index, 1);
          break;
        case "add-item":
          node[key].push(slot());
          break;
        case "add-scanf-arg":
          node.args.push({ type: "un", id: crypto.randomUUID(), op: "&", expr: slot() });
          break;
        case "remove-item":
          node[key].splice(index, 1);
          break;
        case "remove-last":
          node[key].pop();
          break;
        case "toggle-amp": {
          const arg = node.args[index];
          node.args[index] = arg.type === "un" && arg.op === "&" ? arg.expr : { type: "un", id: crypto.randomUUID(), op: "&", expr: arg };
          break;
        }
        case "add-init":
          node.init = slot();
          break;
        case "remove-init":
          node.init = null;
          break;
        case "add-list":
          node.list = [slot()];
          break;
        case "add-return":
          node.value = slot();
          break;
        case "remove-return":
          node.value = null;
          break;
        case "add-for-init":
          node.init = DYN ? { type: "decl", id: crypto.randomUUID(), vtype: "auto", name: "i", init: { type: "num", id: crypto.randomUUID(), value: "0" }, const: false } : parseStatements("int i = 0;")[0];
          break;
        case "add-for-update":
          node.update = DYN ? { type: "incr", id: crypto.randomUUID(), target: { type: "var", id: crypto.randomUUID(), name: "i" }, op: "++", prefix: false } : parseStatements("i++;")[0];
          break;
        default:
          break;
      }
    });
  }

  function nextName(used, base) {
    let i = 1;
    while (used.includes(`${base}${i}`)) i++;
    return `${base}${i}`;
  }

  // ── field edits ──
  let editingKey = null;
  function onFieldInput(el) {
    const { id, field } = el.dataset;
    if (field === "literal") {
      el.size = Math.max(1, el.value.length + 1);
      return; // committed on change
    }
    const key = `${id}:${field}`;
    if (editingKey !== key) {
      doc.snapshot();
      editingKey = key;
    }
    if (el.tagName === "INPUT") el.size = Math.max(field === "name" ? 3 : 2, el.value.length + 1);
    doc.editField(id, field, el.value);
  }

  function onFieldChange(el) {
    const { id, field } = el.dataset;
    editingKey = null;
    if (el.tagName === "SELECT") {
      doc.setField(id, field, el.value);
      return;
    }
    if (field === "literal") commitLiteral(id, el);
    else if (field === "text" && doc.get(id)?.type === "manual") commitManual(id, el.value);
  }

  function commitLiteral(id, el) {
    const node = doc.get(id);
    const text = el.value.trim();
    if (!node) return;
    if (!text) {
      doc.setExpression(id, slot());
      return;
    }
    try {
      const parsed = parseExpression(text);
      el.classList.remove("is-invalid");
      el.removeAttribute("title");
      if (parsed.type === node.type && ["num", "var", "char", "bool"].includes(parsed.type)) {
        const field = { num: "value", var: "name", char: "value", bool: "value" }[parsed.type];
        doc.setField(id, field, parsed[field]);
      } else {
        doc.setExpression(id, parsed);
      }
    } catch (error) {
      el.classList.add("is-invalid");
      el.title = error instanceof LangError ? syntaxErrorMessage(error) : t("editor.invalidValue");
    }
  }

  function commitManual(id, text) {
    if (!text.trim()) return;
    try {
      const nodes = parseStatements(text);
      const entry = doc.entry(id);
      if (!entry || !nodes.length) return;
      doc.change(() => entry.parent[entry.key].splice(entry.index, 1, ...nodes));
    } catch (error) {
      showBanner(t("editor.manualError", { message: error instanceof LangError ? syntaxErrorMessage(error) : "" }));
    }
  }

  /** Clicking an empty hollow slot turns it into a small input to type a value. */
  function openSlotInput(slotEl) {
    if (state.readonly) return;
    const id = slotEl.dataset.id;
    const input = document.createElement("input");
    input.className = "kb-lit__input kb-slot-input";
    input.setAttribute("aria-label", t("editor.aria.slot"));
    input.size = 2;
    input.spellcheck = false;
    slotEl.replaceWith(input);
    input.focus();
    let done = false;
    const commit = (save) => {
      if (done) return;
      done = true;
      const text = input.value.trim();
      if (!save || !text) {
        renderCanvas();
        return;
      }
      try {
        doc.setExpression(id, parseExpression(text));
      } catch (error) {
        renderCanvas();
        showBanner(t("editor.slotError", { text, message: error instanceof LangError ? syntaxErrorMessage(error) : "" }));
      }
    };
    input.addEventListener("input", () => {
      input.size = Math.max(2, input.value.length + 1);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit(true);
      } else if (e.key === "Escape") commit(false);
    });
    input.addEventListener("blur", () => commit(true));
  }

  // ── inserting from the palette (click / keyboard / drop) ──
  // Palette templates keep what the student chose in their dropdowns (type, operator…) before dragging
  const paletteCache = new Map();
  function paletteTemplate(item) {
    if (!paletteCache.has(item.id)) paletteCache.set(item.id, cloneWithIds(item.make()));
    return paletteCache.get(item.id);
  }
  function findInTemplate(nodes, id) {
    const stack = [...nodes];
    while (stack.length) {
      const n = stack.pop();
      if (!n || typeof n !== "object") continue;
      if (n.id === id) return n;
      Object.values(n).forEach((v) => v && typeof v === "object" && stack.push(...(Array.isArray(v) ? v : [v])));
    }
    return null;
  }
  paletteEl?.addEventListener("change", (event) => {
    const sel = event.target.closest("select[data-id]");
    const itemEl = event.target.closest("[data-palette]");
    if (!sel || !itemEl) return;
    const nodes = paletteCache.get(itemEl.dataset.palette);
    const node = nodes && findInTemplate(nodes, sel.dataset.id);
    if (node) node[sel.dataset.field] = sel.value;
  });
  function paletteNodes(itemId) {
    const item = paletteFor(lang).flatMap((c) => c.items).find((i) => i.id === itemId);
    return item ? { item, nodes: cloneWithIds(paletteTemplate(item)) } : null;
  }

  function mainFunction() {
    return doc.program.body.find((n) => n.type === "func" && n.name === "main" && n.body);
  }

  /** Where a click-inserted statement goes: after the selection, or at the end of main(). */
  function insertionPoint(kind) {
    // Python / JavaScript: a script, no main(): after the selection or at the end
    if (DYN) {
      const sel = state.selected ? doc.entry(state.selected) : null;
      if (sel && !isExpression(sel.node) && sel.parent && sel.index != null) return { owner: sel.parent.id, key: sel.key, index: sel.index + 1 };
      return { owner: doc.program.id, key: "body", index: doc.program.body.length };
    }
    const sel = state.selected ? doc.entry(state.selected) : null;
    if (sel && !isExpression(sel.node) && sel.parent && sel.index != null) {
      const isTop = sel.parent.type === "program";
      if ((kind === "top" && isTop) || (kind !== "top" && !isTop) || kind === "both") return { owner: sel.parent.id, key: sel.key, index: sel.index + 1 };
    }
    if (kind === "top") {
      const firstFunc = doc.program.body.findIndex((n) => n.type === "func");
      return { owner: doc.program.id, key: "body", index: firstFunc === -1 ? doc.program.body.length : firstFunc };
    }
    const main = mainFunction();
    if (main) {
      const ret = main.body.findIndex((n) => n.type === "return");
      return { owner: main.id, key: "body", index: ret === -1 ? main.body.length : ret };
    }
    return { owner: doc.program.id, key: "body", index: doc.program.body.length };
  }

  function insertFromPalette(itemId) {
    const found = paletteNodes(itemId);
    if (!found) return;
    const { item, nodes } = found;
    if (item.kind === "expr") {
      const sel = state.selected ? doc.get(state.selected) : null;
      const target = sel && isExpression(sel) ? sel.id : firstEmptySlot();
      if (!target) {
        showBanner(t("editor.noSlot"), "info");
        return;
      }
      doc.setExpression(target, nodes[0]);
      return;
    }
    const at = insertionPoint(item.kind);
    if (!nodes.every((n) => doc.canHold(at.owner, at.key, n.type))) {
      showBanner(t(item.kind === "top" ? "editor.onlyTop" : "editor.onlyInside"), "info");
      return;
    }
    doc.insertStatements(at.owner, at.key, at.index, nodes);
    select(nodes[0].id);
    qs(`[data-id="${nodes[0].id}"]`, canvas)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function firstEmptySlot() {
    for (const { node } of doc.index.values()) if (node.type === "slot") return node.id;
    return null;
  }

  // ── drag and drop wiring ──
  if (!readonly) {
    enableDragAndDrop({
      root,
      canvas,
      palette: paletteEl,
      describe: (source) => {
        if (source.palette) {
          const found = paletteNodes(source.palette);
          return { kind: found.item.kind === "expr" ? "expr" : "stmt", placement: found.item.kind, nodes: found.nodes };
        }
        const node = doc.get(source.id);
        return { kind: isExpression(node) ? "expr" : "stmt", nodes: [node] };
      },
      validate: (source, target) => {
        if (target.trash) return Boolean(source.id);
        if (target.board) return source.kind === "stmt";
        if (target.slot) return source.kind === "expr" && (!source.id || !doc.isInside(target.slot, source.id));
        if (target.stack) {
          if (source.kind !== "stmt") return false;
          if (source.id && doc.isInside(target.stack.owner, source.id)) return false;
          return source.nodes.every((n) => doc.canHold(target.stack.owner, target.stack.key, n.type));
        }
        return false;
      },
      onDrop: (source, target) => {
        if (target.trash) {
          if (state.selected === source.id) state.selected = null;
          doc.remove(source.id);
          return;
        }
        if (target.board) {
          const b = qs(".kb-board", canvas).getBoundingClientRect();
          const z = state.zoom;
          const piece = { id: crypto.randomUUID(), x: Math.max(0, Math.round((target.board.x - b.left) / z)), y: Math.max(0, Math.round((target.board.y - b.top) / z)) };
          if (source.id) {
            // Untie a block of the program: it stays on the board, loose
            piece.nodes = [cloneWithIds(doc.get(source.id))];
            state.loose.push(piece);
            if (state.selected === source.id) state.selected = null;
            doc.remove(source.id);
          } else {
            piece.nodes = source.nodes;
            state.loose.push(piece);
            renderCanvas();
          }
          return;
        }
        if (target.slot) {
          if (source.id) doc.setExpression(target.slot, null, { moveFrom: source.id });
          else doc.setExpression(target.slot, source.nodes[0]);
          return;
        }
        const { owner, key, index } = target.stack;
        if (source.id) doc.moveStatement(source.id, owner, key, index);
        else doc.insertStatements(owner, key, index, source.nodes);
        select(source.id ?? source.nodes[0].id);
      },
    });
  }

  let blockClipboard = null;
  function removeLoose(id) {
    state.loose = state.loose.filter((p) => p.id !== id);
    if (state.selectedLoose === id) state.selectedLoose = null;
    renderCanvas();
  }

  // ── yarn threads: tie loose pieces to the program ──
  function findTie(id, x, y) {
    const piece = state.loose.find((p) => p.id === id);
    if (!piece) return null;
    const els = document.elementsFromPoint(x, y);
    if (els.some((el) => el.closest?.("[data-loose]"))) return null;
    let owner = null;
    let key = "body";
    let index = 0;
    let el = null;
    const stmt = els.map((e) => e.closest?.(".kb-program .kb-stmt")).find(Boolean);
    const stack = stmt?.parentElement?.closest(".kb-stack") ?? els.map((e) => e.closest?.(".kb-program .kb-stack")).find(Boolean);
    if (stmt && stack) {
      const children = [...stack.children].filter((c) => c.classList.contains("kb-stmt"));
      ({ owner, key } = stack.dataset);
      const child = children.find((c) => c === stmt || c.contains(stmt));
      const box = child.getBoundingClientRect();
      // Upper half of a block: tie before it; lower half: after it
      index = children.indexOf(child) + (y < box.top + box.height / 2 ? 0 : 1);
      el = stmt;
    } else if (stack) {
      ({ owner, key } = stack.dataset);
      index = [...stack.children].filter((c) => c.classList.contains("kb-stmt")).length;
      el = stack;
    } else if (els.some((e) => e.closest?.("[data-spool]"))) {
      owner = doc.program.id;
      el = qs("[data-spool]", canvas);
    }
    if (!owner) return null;
    return { ok: piece.nodes.every((n) => doc.canHold(owner, key, n.type)), owner, key, index, el };
  }

  if (!readonly) {
    enableYarnBoard({
      canvas,
      isReadonly: () => state.readonly,
      getZoom: () => state.zoom,
      findTie,
      onTie(id, target) {
        const piece = state.loose.find((p) => p.id === id);
        state.loose = state.loose.filter((p) => p.id !== id);
        doc.insertStatements(target.owner, target.key, target.index, piece.nodes);
        select(piece.nodes[0].id);
        const tied = qs(`[data-id="${piece.nodes[0].id}"]`, canvas);
        tied?.classList.add("is-tied");
        setTimeout(() => tied?.classList.remove("is-tied"), 900);
      },
      onTieFail: (target) => showBanner(t(doc.program.id === target.owner ? "editor.onlyInside" : "editor.yarn.cantTie"), "info"),
      onMovePiece(id, pos) {
        const piece = state.loose.find((p) => p.id === id);
        if (piece) Object.assign(piece, pos);
      },
      onMoveProgram: (pos) => {
        state.programPos = pos;
      },
      onSelectPiece(id) {
        state.selectedLoose = id;
        canvas.focus({ preventScroll: true }); // so Delete reaches the editor
        qsa(".kb-loose", canvas).forEach((el) => el.classList.toggle("is-selected", el.dataset.loose === id));
      },
      onDropOnPalette(id, at) {
        if (!paletteEl) return false;
        const r = paletteEl.getBoundingClientRect();
        if (at.x < r.left || at.x > r.right || at.y < r.top || at.y > r.bottom) return false;
        removeLoose(id);
        return true;
      },
    });
  }

  // ── zoom: blocks and code each have their own (Ctrl + wheel or the magnifying glasses) ──
  const zooms = {};
  function makeZoom(name, area, controls, apply, key) {
    const label = qs(".kbe__zoom-level", controls);
    const zoom = {
      value: Number(local.get(key)) || 1,
      set(value) {
        zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value * 10) / 10));
        apply(zoom.value);
        label.textContent = `${Math.round(zoom.value * 100)}%`;
        local.set(key, zoom.value);
      },
    };
    controls.dataset.zoomTarget = name;
    area.addEventListener(
      "wheel",
      (event) => {
        if (!event.ctrlKey && !event.metaKey) return; // plain wheel keeps scrolling
        event.preventDefault();
        zoom.set(zoom.value + (event.deltaY < 0 ? 0.1 : -0.1));
      },
      { passive: false },
    );
    zooms[name] = zoom;
    zoom.set(zoom.value);
    return zoom;
  }
  const blockZoom = makeZoom("blocks", canvas, qs(".kbe__canvas-wrap .kbe__zoom", root), (z) => canvas.style.setProperty("--kb-zoom", z), ZOOM_KEY);
  Object.defineProperty(state, "zoom", { get: () => blockZoom.value });
  const codeBox = qs(".kbe__code", root);
  const codeZoomEl = document.createElement("div");
  codeZoomEl.innerHTML = qs(".kbe__canvas-wrap .kbe__zoom", root).outerHTML;
  codeBox.append(codeZoomEl.firstElementChild);
  makeZoom("code", codeBox, qs(".kbe__code > .kbe__zoom", root), (z) => {
    codeBox.style.setProperty("--cv-zoom", z);
    codeView.refresh();
  }, "kpc.code-zoom");
  // ── events ──
  root.addEventListener("click", (event) => {
    const zoomBtn = event.target.closest("[data-zoom]");
    if (zoomBtn) {
      const kind = zoomBtn.dataset.zoom;
      const zoom = zooms[zoomBtn.closest("[data-zoom-target]").dataset.zoomTarget];
      return zoom.set(kind === "reset" ? 1 : zoom.value + (kind === "in" ? 0.1 : -0.1));
    }
    const looseDel = event.target.closest("[data-loose-del]");
    if (looseDel) {
      state.loose = state.loose.filter((p) => p.id !== looseDel.dataset.looseDel);
      return renderCanvas();
    }
    const viewBtn = event.target.closest("[data-view-btn]");
    if (viewBtn) return setView(viewBtn.dataset.viewBtn);
    const cmd = event.target.closest("[data-cmd]");
    if (cmd) return runCommand(cmd.dataset.cmd);
    const toggle = event.target.closest("[data-toggle-cat]");
    if (toggle) {
      state.openCategory = state.openCategory === toggle.dataset.toggleCat ? null : toggle.dataset.toggleCat;
      return renderPalette();
    }
    // Palette blocks are dragged, not clicked (a click would drop them in the middle of the board)
    if (event.target.closest("[data-palette]")) return undefined;
    if (!canvas.contains(event.target)) return undefined;
    const btn = event.target.closest("[data-action]");
    if (btn && !state.readonly) return action(btn);
    const emptySlot = event.target.closest(".kb-slot");
    if (emptySlot) {
      select(emptySlot.dataset.id);
      return openSlotInput(emptySlot);
    }
    const block = event.target.closest("[data-id].kb, [data-id].kb-lit");
    select(block ? block.dataset.id : null);
    return undefined;
  });

  root.addEventListener("keydown", (event) => {
    if (event.target.closest(".kb-palette__item, [data-palette]") && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      insertFromPalette(event.target.closest("[data-palette]").dataset.palette);
      return;
    }
    if (event.target.classList.contains("kb-slot") && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openSlotInput(event.target);
      return;
    }
    const inField = event.target.matches("input, textarea, select");
    // Loose (untied) piece selected: Delete removes it
    if (!inField && !state.readonly && state.selectedLoose && (event.key === "Delete" || event.key === "Backspace")) {
      event.preventDefault();
      removeLoose(state.selectedLoose);
      return;
    }
    // Ctrl+C / Ctrl+V: copy and paste blocks (the code view keeps the normal text copy / paste)
    if ((event.ctrlKey || event.metaKey) && !inField && !state.readonly && ["c", "v"].includes(event.key.toLowerCase())) {
      if (event.key.toLowerCase() === "c") {
        const node = state.selected ? doc.get(state.selected) : null;
        if (node && !isExpression(node)) {
          blockClipboard = structuredClone(node);
          navigator.clipboard?.writeText(snippetOf(node)).catch(() => {});
          showBanner(t("editor.copied"), "info");
          setTimeout(() => showBanner(null), 1200);
        }
      } else if (blockClipboard) {
        const copy = cloneWithIds(blockClipboard);
        const at = insertionPoint("both");
        if (doc.canHold(at.owner, at.key, copy.type)) {
          doc.insertStatements(at.owner, at.key, at.index, [copy]);
          select(copy.id);
        }
      }
      event.preventDefault();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && !inField && !state.readonly) {
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        runCommand(event.shiftKey ? "redo" : "undo");
      } else if (event.key.toLowerCase() === "y") {
        event.preventDefault();
        runCommand("redo");
      } else if (event.key.toLowerCase() === "d") {
        event.preventDefault();
        runCommand("duplicate");
      } else if (event.key === "Enter") {
        event.preventDefault();
        onRun?.();
      }
    }
    if (!inField && !state.readonly && state.selected && canvas.contains(document.activeElement ?? canvas)) {
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        runCommand("delete");
      } else if (event.altKey && event.key === "ArrowUp") {
        event.preventDefault();
        runCommand("up");
      } else if (event.altKey && event.key === "ArrowDown") {
        event.preventDefault();
        runCommand("down");
      }
    }
  });

  canvas.addEventListener("input", (event) => {
    if (event.target.dataset.field) onFieldInput(event.target);
  });
  canvas.addEventListener("change", (event) => {
    if (event.target.dataset.field) onFieldChange(event.target);
  });
  canvas.addEventListener("focusout", (event) => {
    if (event.target.dataset.field && event.target.tagName === "INPUT" && event.target.dataset.field !== "literal") {
      editingKey = null;
      // Field edits skip re-rendering while typing: refresh once the field is left
      if (!canvas.contains(event.relatedTarget)) setTimeout(() => renderCanvas(), 0);
    }
  });
  paletteEl?.addEventListener("input", (event) => {
    if (event.target.matches(".kbe__search")) {
      state.paletteFilter = event.target.value;
      renderPalette();
    }
  });

  // ── public API ──
  const api = {
    lang,
    doc,
    getCode: () => currentCode(),
    getProgram: () => doc.program,
    hasSyntaxError: () => Boolean(state.syntaxError),
    looseCount: () => state.loose.length,
    toggleBreakpoint,
    /** F9: breakpoint on the selected block (blocks view) or on the cursor line (code view) */
    toggleBreakpointHere() {
      const line = state.view === "blocks" && state.selected ? lineOfNode(state.selected) : codeView.cursorLine();
      toggleBreakpoint(line);
    },
    breakpoints: () => [...state.breakpoints],
    setExecLine,
    /** Git-style marks in the code view: Map(line -> "new" | "changed" | "latest") */
    setLineClasses: (classes) => codeView.setLineClasses(classes),
    getView: () => state.view,
    syntaxError: () => state.syntaxError,
    setCode(text) {
      state.codeText = text;
      state.codeIsSource = true;
      codeView.setValue(text);
      syncFromCode();
    },
    /** Diagnostics from the server: [{ severity, code, line, params }] */
    setDiagnostics(list) {
      state.diagnostics = list ?? [];
      applyMarks();
      renderCanvas();
    },
    setReadonly(value) {
      state.readonly = value;
      root.classList.toggle("is-readonly", value);
      renderCanvas();
    },
    select,
    selection: () => (state.selected ? describeSelection(state.selected) : null),
    revealLine(line) {
      const id = nodeAtLine(line);
      if (id) {
        select(id);
        qs(`[data-id="${id}"]`, canvas)?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      codeView.revealLine(line);
    },
    setView,
    typesFor: () => typesFor(lang),
  };

  setView(state.view);
  renderPalette();
  rebuildLineMap();
  if (initialError) showBanner(t("editor.syntaxBanner", { line: initialError.line, message: syntaxErrorMessage(initialError) }));
  applyMarks();
  renderCanvas();
  // Python / JavaScript: build the blocks from the starting code (parsed on the server)
  if (DYN && code.trim()) syncFromCode();
  return api;
}

/** A small kitten (MichiCode's colours) sitting by the main yarn ball, batting it with its paw. */
function PlayingCat() {
  return raw(`<svg class="kb-cat" viewBox="0 0 64 60" width="58" height="54" aria-hidden="true">
    <path class="kb-cat__tail" d="M14 50 C2 48 2 34 10 30" fill="none" stroke="#8a7464" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="24" cy="44" rx="14" ry="12" fill="#f6efe6" stroke="#cdbfb1" stroke-width="1.5"/>
    <g class="kb-cat__head">
      <path d="M14 22 L16 8 L24 17 Z" fill="#8a7464"/><path d="M34 22 L33 8 L25 17 Z" fill="#8a7464"/>
      <path d="M16.5 19 L17.5 12 L21.5 17 Z" fill="#f2b8c6"/><path d="M31.5 19 L30.8 12 L27.5 17 Z" fill="#f2b8c6"/>
      <circle cx="24" cy="25" r="12" fill="#f6efe6" stroke="#cdbfb1" stroke-width="1.5"/>
      <ellipse cx="24" cy="28" rx="7" ry="5.5" fill="#d8c8b8"/>
      <ellipse cx="19.5" cy="24" rx="2" ry="2.6" fill="#4a7fb5"/><ellipse cx="28.5" cy="24" rx="2" ry="2.6" fill="#4a7fb5"/>
      <circle cx="20" cy="23.2" r=".7" fill="#fff"/><circle cx="29" cy="23.2" r=".7" fill="#fff"/>
      <path d="M22.6 28 h2.8 l-1.4 1.6 z" fill="#d97a93"/>
      <path d="M24 29.6 q-1.6 2 -3.4 .8 M24 29.6 q1.6 2 3.4 .8" fill="none" stroke="#8a7464" stroke-width=".9" stroke-linecap="round"/>
    </g>
    <ellipse cx="17" cy="54" rx="4.5" ry="3" fill="#f6efe6" stroke="#cdbfb1" stroke-width="1.2"/>
    <g class="kb-cat__paw"><ellipse cx="37" cy="44" rx="4.5" ry="3.2" fill="#f6efe6" stroke="#cdbfb1" stroke-width="1.2"/></g>
  </svg>`);
}