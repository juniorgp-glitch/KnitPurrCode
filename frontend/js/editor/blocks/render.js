/**
 * AST -> block HTML, following the design sheet:
 *  ○  hollow slots for numbers / variables / nested operator blocks,
 *  [tipo ▾] dropdowns for data types,
 *  ⊕  buttons for optional parts (else if, else, parameters, arguments),
 *  ✎  dashed manual-writing gaps for headers, printf/scanf formats and free code.
 * Every interactive element carries data-id (+ data-field / data-action) for delegation.
 */
import { t } from "../../i18n/index.js";
import { html, raw } from "../../utils/dom.js";
import { ASSIGN_OPERATORS, categoryOf, operatorGroup, typesFor } from "./catalog.js";

const size = (text, min = 1) => Math.max(min, String(text ?? "").length + 1);

function TypeSelect(node, field, ctx, opts = {}) {
  const value = node[field] ?? "int";
  const types = typesFor(ctx.lang, { allowVoid: opts.allowVoid, current: value });
  return html`<select class="kb-type" data-id="${node.id}" data-field="${field}" aria-label="${t("editor.aria.type")}" ${ctx.readonly && !ctx.paletteEditable ? "disabled" : ""}>${types.map(
    (ty) => html`<option value="${ty}" ${ty === value ? "selected" : ""}>${ty}</option>`,
  )}</select>`;
}

function NameInput(node, field = "name", placeholderKey = "editor.ph.name", extra = "") {
  const value = node[field] ?? "";
  return html`<input class="kb-name ${extra}" data-id="${node.id}" data-field="${field}" value="${value}" size="${size(value, 3)}" placeholder="${t(placeholderKey)}" aria-label="${t(placeholderKey)}" spellcheck="false" autocomplete="off" autocapitalize="off">`;
}

/** Manual-writing gap: dashed, monospace, pencil icon. Kept verbatim and evaluated. */
function Gap(node, field, placeholderKey, ctx) {
  const value = node[field] ?? "";
  return html`<span class="kb-gap"><span class="kb-gap__icon" aria-hidden="true">✎</span><input class="kb-gap__input" data-id="${node.id}" data-field="${field}" value="${value}" size="${size(value, 4)}" placeholder="${t(placeholderKey)}" aria-label="${t(placeholderKey)}" spellcheck="false" autocomplete="off" ${ctx.readonly ? "readonly" : ""}></span>`;
}

const PY_OPS = { "&&": "and", "||": "or" };
const JS_OPS = { "==": "===", "!=": "!==" };
function OpSelect(node, options, ctx) {
  const label = (op) => (isPy(ctx) ? PY_OPS[op] : ctx.lang === "js" ? JS_OPS[op] : null) ?? op;
  return html`<select class="kb-op" data-id="${node.id}" data-field="op" aria-label="${t("editor.aria.operator")}" ${ctx.readonly && !ctx.paletteEditable ? "disabled" : ""}>${options.map(
    (op) => html`<option value="${op}" ${op === node.op ? "selected" : ""}>${label(op)}</option>`,
  )}</select>`;
}

function AddButton(id, action, labelKey, extra = "") {
  return html`<button type="button" class="kb-add" data-id="${id}" data-action="${action}" ${raw(extra)} title="${t(labelKey)}" aria-label="${t(labelKey)}">+</button>`;
}

/** "−" next to a "+": removes the last item of an optional list (parameters, arguments…). */

function RemoveButton(id, action, labelKey, extra = "") {
  return html`<button type="button" class="kb-remove" data-id="${id}" data-action="${action}" ${raw(extra)} title="${t(labelKey)}" aria-label="${t(labelKey)}">×</button>`;
}

const kw = (text) => html`<span class="kb-kw">${text}</span>`;
const punct = (text) => html`<span class="kb-p">${text}</span>`;
// Python and JavaScript share the blocks; only the words around them change
const isDyn = (ctx) => ctx.lang === "py" || ctx.lang === "js";
const isPy = (ctx) => ctx.lang === "py";
const semi = (ctx) => (isPy(ctx) ? "" : punct(";"));
const colon = (ctx) => (isPy(ctx) ? punct(":") : "");

function catAttrs(node) {
  return raw(`data-cat="${categoryOf(node)}"`);
}

// ── expressions ──
export function Expr(node, ctx) {
  if (!node) return "";
  const err = ctx.errors?.has(node.id) ? "kb--error" : "";
  const sel = ctx.selected === node.id ? "is-selected" : "";
  switch (node.type) {
    case "slot":
      return html`<span class="kb-slot ${err}" data-id="${node.id}" data-drop="expr" tabindex="0" role="button" aria-label="${t("editor.aria.slot")}" title="${t("editor.slotHint")}"></span>`;
    case "num":
    case "char":
    case "bool":
    case "var": {
      const text = node.type === "num" ? node.value : node.type === "char" ? `'${node.value}'` : node.type === "bool" ? (isPy(ctx) ? (node.value ? "True" : "False") : String(node.value)) : node.name;
      const varClass = node.type === "var" ? "kb-lit--var" : "";
      return html`<span class="kb-lit ${varClass} ${err} ${sel}" data-id="${node.id}" data-drop="expr" data-drag="expr"><input class="kb-lit__input" data-id="${node.id}" data-field="literal" value="${text}" size="${size(text)}" aria-label="${node.type === "var" ? t("editor.aria.variable") : t("editor.aria.value")}" spellcheck="false" autocomplete="off" ${ctx.readonly ? "readonly" : ""}></span>`;
    }
    case "str":
      return html`<span class="kb-lit kb-lit--str ${err} ${sel}" data-id="${node.id}" data-drop="expr" data-drag="expr">"<input class="kb-lit__input" data-id="${node.id}" data-field="value" value="${node.value}" size="${size(node.value, 2)}" aria-label="${t("editor.aria.text")}" spellcheck="false" autocomplete="off" ${ctx.readonly ? "readonly" : ""}>"</span>`;
    case "bin": {
      const group = operatorGroup(node.op);
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${Expr(node.left, ctx)}${group.length > 1 ? OpSelect(node, group, ctx) : punct(node.op)}${Expr(node.right, ctx)}</span>`;
    }
    case "list":
      return html`<span class="kb kb-expr ${err} ${sel}" data-cat="data" data-id="${node.id}" data-drop="expr" data-drag="expr">${punct("[")}${Args(node, "items", ctx, { addLabel: "editor.add.element" })}${punct("]")}</span>`;
    case "prop":
      return html`<span class="kb kb-expr ${err} ${sel}" data-cat="data" data-id="${node.id}" data-drop="expr" data-drag="expr">${Expr(node.obj, ctx)}${punct(".")}${NameInput(node, "name", "editor.ph.method")}</span>`;
    case "un":
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${node.op === "!" && isPy(ctx) ? kw("not") : punct(node.op)}${Expr(node.expr, ctx)}</span>`;
    case "incdec":
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${node.prefix ? punct(node.op) : ""}${Expr(node.target, ctx)}${node.prefix ? "" : punct(node.op)}</span>`;
    case "cast":
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${punct("(")}${TypeSelect(node, "vtype", ctx)}${punct(")")}${Expr(node.expr, ctx)}</span>`;
    case "call":
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${NameInput(node, "name", "editor.ph.function")}${punct("(")}${Args(node, "args", ctx)}${punct(")")}</span>`;
    case "mcall":
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${Expr(node.obj, ctx)}${punct(".")}${NameInput(node, "name", "editor.ph.method")}${punct("(")}${Args(node, "args", ctx)}${punct(")")}</span>`;
    case "index":
      return html`<span class="kb kb-expr ${err} ${sel}" data-cat="data" data-id="${node.id}" data-drop="expr" data-drag="expr">${Expr(node.obj, ctx)}${punct("[")}${Expr(node.index, ctx)}${punct("]")}</span>`;
    case "ternary":
      return html`<span class="kb kb-expr ${err} ${sel}" ${catAttrs(node)} data-id="${node.id}" data-drop="expr" data-drag="expr">${Expr(node.cond, ctx)}${punct("?")}${Expr(node.then, ctx)}${punct(":")}${Expr(node.else, ctx)}</span>`;
    default:
      return html`<span class="kb-lit">?</span>`;
  }
}

/** Argument list with ⊕ to add and × to remove (function calls, printf, cout…). */
function Args(node, key, ctx, { addLabel = "editor.add.arg", prefix = null, min = 0 } = {}) {
  const list = node[key] ?? [];
  return html`${list.map(
    (arg, i) => html`${i > 0 || prefix ? punct(prefix ?? ",") : ""}<span class="kb-arg">${Expr(arg, ctx)}${!ctx.readonly && list.length > min ? RemoveButton(node.id, "remove-item", "editor.remove.arg", `data-key="${key}" data-index="${i}"`) : ""}</span>`,
  )}${ctx.readonly ? "" : html`${AddButton(node.id, "add-item", addLabel, `data-key="${key}"`)}`}`;
}

// ── statements ──
export function Stack(owner, key, list, ctx, { emptyKey = "editor.dropHere" } = {}) {
  return html`<div class="kb-stack" data-owner="${owner.id}" data-key="${key}">${(list ?? []).map((n) => Statement(n, ctx))}${(list ?? []).length ? "" : html`<div class="kb-stack__empty">${t(emptyKey)}</div>`}</div>`;
}

function stmtClass(node, ctx, extra = "") {
  const err = ctx.errors?.has(node.id) ? "kb--error" : "";
  const warn = ctx.warnings?.has(node.id) ? "kb--warning" : "";
  const sel = ctx.selected === node.id ? "is-selected" : "";
  const live = ctx.highlight === node.id ? "is-live is-exec" : "";
  const bp = ctx.breakpoints?.has(node.id) ? "has-bp" : "";
  return `kb kb-stmt ${extra} ${err} ${warn} ${sel} ${live} ${bp}`;
}

const KNOT = raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 15c3 0 4-8 9-8s5 8 2 8-3-6 1-8 6 3 6 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M3 15c3 0 6 3 10 1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>');

function ErrorBadge(node, ctx) {
  const message = ctx.errors?.get(node.id) ?? ctx.warnings?.get(node.id);
  if (!message) return "";
  // Errors are drawn as a knot in the yarn ("hay un nudo en el código"); warnings keep the "!"
  return ctx.errors?.has(node.id)
    ? html`<span class="kb-badge kb-badge--knot" role="note" title="${t("editor.yarn.knotHere")}: ${message}" aria-label="${t("editor.yarn.knotHere")}: ${message}">${KNOT}</span>`
    : html`<span class="kb-badge kb-badge--warn" role="note" title="${message}">!</span>`;
}

function Simple(node, ctx, content) {
  return html`<div class="${stmtClass(node, ctx)}" ${catAttrs(node)} data-id="${node.id}" data-drag="stmt"><span class="kb-grip" aria-hidden="true"></span>${content}${ErrorBadge(node, ctx)}</div>`;
}

function CBlock(node, ctx, head, sections) {
  return html`<div class="${stmtClass(node, ctx, "kb-c")}" ${catAttrs(node)} data-id="${node.id}" data-drag="stmt">
    <div class="kb-c__head"><span class="kb-grip" aria-hidden="true"></span>${head}${ErrorBadge(node, ctx)}</div>
    ${sections}
    <div class="kb-c__foot"></div>
  </div>`;
}

function Mouth(owner, key, list, ctx) {
  return html`<div class="kb-c__mouth"><span class="kb-c__arm" aria-hidden="true"></span>${Stack(owner, key, list, ctx)}</div>`;
}

/** Inline statement used inside for (…) headers. */
function Inline(node, ctx, role) {
  if (!node) return ctx.readonly ? "" : AddButton(ctx.ownerId, role === "init" ? "add-for-init" : "add-for-update", "editor.add.part");
  switch (node.type) {
    case "decl":
      return html`<span class="kb-inline" data-id="${node.id}">${isDyn(ctx) && node.vtype === "auto" ? kw("let") : TypeSelect(node, "vtype", ctx)}${NameInput(node)}${node.init ? html`${punct("=")}${Expr(node.init, ctx)}` : ""}</span>`;
    case "assign":
      return html`<span class="kb-inline" data-id="${node.id}">${Expr(node.target, ctx)}${OpSelect(node, ASSIGN_OPERATORS, ctx)}${Expr(node.value, ctx)}</span>`;
    case "incr":
      return html`<span class="kb-inline" data-id="${node.id}">${Expr(node.target, ctx)}${OpSelect(node, ["++", "--"], ctx)}</span>`;
    case "exprstmt":
      return html`<span class="kb-inline" data-id="${node.id}">${Expr(node.expr, ctx)}</span>`;
    default:
      return "";
  }
}

export function Statement(node, ctx) {
  switch (node.type) {
    case "include":
      return Simple(node, ctx, html`${kw("#include")}${Gap(node, "header", "editor.ph.header", ctx)}`);
    case "using":
      return Simple(node, ctx, html`${kw("using namespace")}${NameInput(node, "ns", "editor.ph.namespace")}${punct(";")}`);
    case "define":
      return Simple(node, ctx, html`${kw("#define")}${NameInput(node, "name", "editor.ph.constName", "kb-name--const")}${Expr(node.value, ctx)}`);
    case "comment":
      return Simple(node, ctx, html`${punct(isPy(ctx) ? "#" : "//")}${Gap(node, "text", "editor.ph.comment", ctx)}`);
    case "print":
      return Simple(node, ctx, html`${kw(isPy(ctx) ? "print" : "console.log")}${punct("(")}${Args(node, "items", ctx, { addLabel: "editor.add.output" })}${punct(")")}${semi(ctx)}`);
    case "forrange":
      return CBlock(node, ctx, html`${kw("for")}${NameInput(node)}${kw("in range")}${punct("(")}${Expr(node.start, ctx)}${punct(",")}${Expr(node.stop, ctx)}${punct(",")}${Expr(node.step, ctx)}${punct("):")}`, Mouth(node, "body", node.body, ctx));
    case "raw":
      return Simple(node, ctx, html`${Gap(node, "text", "editor.ph.code", ctx)}<span class="kb-note">${t("editor.rawNote")}</span>`);
    case "manual":
      return Simple(node, ctx, html`${Gap(node, "text", "editor.ph.manual", ctx)}`);
    case "decl": {
      if (isDyn(ctx) && node.vtype === "auto") {
        const value = node.init ? Expr(node.init, ctx) : ctx.readonly ? "" : AddButton(node.id, "add-init", "editor.add.init");
        return Simple(node, ctx, html`${isPy(ctx) ? "" : kw(node.const ? "const" : "let")}${NameInput(node, "name", "editor.ph.name")}${punct("=")}${value}${semi(ctx)}`);
      }
      let tail = "";
      if (node.array) {
        tail = html`${punct("[")}${node.size ? Expr(node.size, ctx) : ""}${punct("]")}${node.list ? html`${punct("= {")}${Args(node, "list", ctx, { addLabel: "editor.add.element" })}${punct("}")}` : node.init ? html`${punct("=")}${Expr(node.init, ctx)}` : ctx.readonly ? "" : AddButton(node.id, "add-list", "editor.add.values")}`;
      } else if (node.ctor) {
        tail = html`${punct("(")}${Args(node, "ctor", ctx)}${punct(")")}`;
      } else if (node.list) {
        tail = html`${punct("= {")}${Args(node, "list", ctx, { addLabel: "editor.add.element" })}${punct("}")}`;
      } else if (node.init) {
        tail = html`${punct("=")}${Expr(node.init, ctx)}${ctx.readonly ? "" : RemoveButton(node.id, "remove-init", "editor.remove.init")}`;
      } else if (!ctx.readonly) {
        tail = AddButton(node.id, "add-init", "editor.add.init");
      }
      return Simple(node, ctx, html`${node.const ? kw("const") : ""}${TypeSelect(node, "vtype", ctx)}${NameInput(node, "name", node.const ? "editor.ph.constName" : "editor.ph.name", node.const ? "kb-name--const" : "")}${tail}${punct(";")}`);
    }
    case "assign":
      return Simple(node, ctx, html`${Expr(node.target, ctx)}${OpSelect(node, isPy(ctx) ? [...ASSIGN_OPERATORS, "//=", "**="] : ASSIGN_OPERATORS, ctx)}${Expr(node.value, ctx)}${semi(ctx)}`);
    case "incr":
      return Simple(node, ctx, html`${Expr(node.target, ctx)}${OpSelect(node, ["++", "--"], ctx)}${semi(ctx)}`);
    case "exprstmt":
      return Simple(node, ctx, html`${Expr(node.expr, ctx)}${semi(ctx)}`);
    case "return":
      return Simple(node, ctx, html`${kw("return")}${node.value ? html`${Expr(node.value, ctx)}${ctx.readonly ? "" : RemoveButton(node.id, "remove-return", "editor.remove.value")}` : ctx.readonly ? "" : AddButton(node.id, "add-return", "editor.add.value")}${semi(ctx)}`);
    case "break":
    case "continue":
      return Simple(node, ctx, html`${kw(node.type)}${semi(ctx)}`);
    case "printf":
      return Simple(node, ctx, html`${kw("printf")}${punct('("')}${Gap(node, "format", "editor.ph.format", ctx)}${punct('"')}${Args(node, "args", ctx, { prefix: ",", addLabel: "editor.add.arg" })}${punct(");")}`);
    case "scanf":
      return Simple(node, ctx, html`${kw("scanf")}${punct('("')}${Gap(node, "format", "editor.ph.scanf", ctx)}${punct('"')}${ScanfArgs(node, ctx)}${punct(");")}`);
    case "cout":
      return Simple(node, ctx, html`${node.std ? kw("std::cout") : kw("cout")}${Args(node, "items", ctx, { prefix: "<<", addLabel: "editor.add.output", min: 1 })}${punct(";")}`);
    case "cin":
      return Simple(node, ctx, html`${node.std ? kw("std::cin") : kw("cin")}${Args(node, "targets", ctx, { prefix: ">>", addLabel: "editor.add.input", min: 1 })}${punct(";")}`);
    case "if":
      return IfBlock(node, ctx);
    case "while":
      return CBlock(node, ctx, isPy(ctx) ? html`${kw("while")}${Expr(node.cond, ctx)}${colon(ctx)}` : html`${kw("while")}${punct("(")}${Expr(node.cond, ctx)}${punct(")")}`, Mouth(node, "body", node.body, ctx));
    case "dowhile":
      return html`<div class="${stmtClass(node, ctx, "kb-c")}" ${catAttrs(node)} data-id="${node.id}" data-drag="stmt">
        <div class="kb-c__head"><span class="kb-grip" aria-hidden="true"></span>${kw("do")}${ErrorBadge(node, ctx)}</div>
        ${Mouth(node, "body", node.body, ctx)}
        <div class="kb-c__mid">${kw("while")}${punct("(")}${Expr(node.cond, ctx)}${punct(");")}</div>
      </div>`;
    case "for": {
      const inner = { ...ctx, ownerId: node.id };
      return CBlock(node, ctx, html`${kw("for")}${punct("(")}${Inline(node.init, inner, "init")}${punct(";")}${node.cond ? Expr(node.cond, ctx) : ""}${punct(";")}${Inline(node.update, inner, "update")}${punct(")")}`, Mouth(node, "body", node.body, ctx));
    }
    case "foreach":
      if (isDyn(ctx)) {
        const head = isPy(ctx) ? html`${kw("for")}${NameInput(node)}${kw("in")}${Expr(node.iter, ctx)}${colon(ctx)}` : html`${kw("for")}${punct("(")}${kw("const")}${NameInput(node)}${kw("of")}${Expr(node.iter, ctx)}${punct(")")}`;
        return CBlock(node, ctx, head, Mouth(node, "body", node.body, ctx));
      }
      return CBlock(node, ctx, html`${kw("for")}${punct("(")}${TypeSelect(node, "vtype", ctx)}${node.ref ? punct("&") : ""}${NameInput(node)}${punct(":")}${Expr(node.iter, ctx)}${punct(")")}`, Mouth(node, "body", node.body, ctx));
    case "func":
      return FuncBlock(node, ctx);
    default:
      return Simple(node, ctx, html`<span class="kb-note">${node.type}</span>`);
  }
}

function ScanfArgs(node, ctx) {
  return html`${node.args.map((arg, i) => {
    const amp = arg.type === "un" && arg.op === "&";
    const target = amp ? arg.expr : arg;
    return html`${punct(",")}<span class="kb-arg"><button type="button" class="kb-amp ${amp ? "is-on" : ""}" data-id="${node.id}" data-action="toggle-amp" data-index="${i}" aria-pressed="${String(amp)}" title="${t("editor.ampHint")}" ${ctx.readonly ? "disabled" : ""}>&amp;</button>${Expr(target, ctx)}${ctx.readonly ? "" : RemoveButton(node.id, "remove-item", "editor.remove.arg", `data-key="args" data-index="${i}"`)}</span>`;
  })}${ctx.readonly ? "" : html`${AddButton(node.id, "add-scanf-arg", "editor.add.input")}`}`;
}

function IfBlock(node, ctx) {
  const sections = node.branches.map((branch, i) => {
    const head = html`${i === 0 ? "" : html`${kw(isPy(ctx) ? "elif" : "else if")}`}`;
    const cond = isPy(ctx) ? html`${Expr(branch.cond, ctx)}${colon(ctx)}` : html`${punct("(")}${Expr(branch.cond, ctx)}${punct(")")}`;
    if (i === 0) return Mouth(branch, "body", branch.body, ctx);
    return html`<div class="kb-c__mid" data-id="${branch.id}">${head}${cond}${ctx.readonly ? "" : RemoveButton(node.id, "remove-branch", "editor.remove.elseif", `data-index="${i}"`)}</div>${Mouth(branch, "body", branch.body, ctx)}`;
  });
  const elsePart = node.orelse
    ? html`<div class="kb-c__mid">${kw("else")}${colon(ctx)}${ctx.readonly ? "" : RemoveButton(node.id, "remove-else", "editor.remove.else")}</div>${Mouth(node, "orelse", node.orelse, ctx)}`
    : "";
  const first = node.branches[0];
  const adders = ctx.readonly
    ? ""
    : html`<span class="kb-adders">${AddButton(node.id, "add-elseif", "editor.add.elseif")}${node.orelse ? "" : AddButton(node.id, "add-else", "editor.add.else", 'data-variant="else"')}</span>`;
  const firstCond = isPy(ctx) ? html`${Expr(first.cond, ctx)}${colon(ctx)}` : html`${punct("(")}${Expr(first.cond, ctx)}${punct(")")}`;
  return CBlock(node, ctx, html`${kw("if")}${firstCond}${adders}`, html`${sections}${elsePart}`);
}

function FuncBlock(node, ctx) {
  const params = node.params.map(
    (p, i) => html`${i > 0 ? punct(",") : ""}<span class="kb-param" data-id="${p.id}">${isDyn(ctx) ? "" : TypeSelect(p, "vtype", ctx)}${p.ref ? punct("&") : ""}${NameInput(p, "name", "editor.ph.param")}${p.array ? punct("[]") : ""}${ctx.readonly ? "" : RemoveButton(node.id, "remove-param", "editor.remove.param", `data-index="${i}"`)}</span>`,
  );
  const lead = isDyn(ctx) ? kw(isPy(ctx) ? "def" : "function") : TypeSelect(node, "ret", ctx, { allowVoid: true });
  const head = html`${lead}${NameInput(node, "name", "editor.ph.function")}${punct("(")}${params}${ctx.readonly ? "" : html`${AddButton(node.id, "add-param", "editor.add.param")}`}${punct(isPy(ctx) ? "):" : ")")}`;
  if (node.body === null) return Simple(node, ctx, html`${head}${punct(";")}`);
  return CBlock(node, ctx, head, Mouth(node, "body", node.body, ctx));
}

/** Whole program (top-level stack). */
export function Program(program, ctx) {
  return Stack(program, "body", program.body, ctx, { emptyKey: "editor.emptyProgram" });
}

/** Palette item preview: the real block, read-only. */
export function PaletteItem(item, nodes, ctx) {
  const preview = { ...ctx, readonly: true, paletteEditable: ctx.paletteEditable, errors: null, warnings: null, selected: null };
  const content = item.kind === "expr" ? Expr(nodes[0], preview) : nodes.map((n) => Statement(n, preview));
  return html`<div class="kb-palette__item" data-palette="${item.id}" data-kind="${item.kind}" tabindex="0" role="button" aria-label="${t(`editor.blocks.${item.tip ?? item.id}`, { op: item.op ?? "" })}" title="${t(`editor.blocks.${item.tip ?? item.id}`, { op: item.op ?? "" })}">${content}</div>`;
}
