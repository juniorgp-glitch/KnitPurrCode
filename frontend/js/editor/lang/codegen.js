/**
 * AST -> C / C++ source code. Deterministic formatting (4-space indent, K&R braces) and
 * minimal parentheses from operator precedence. Returns the code plus a map
 * nodeId -> line so errors reported by line can be shown on the right block.
 * Empty slots are written as `__` (parsed back to empty slots).
 */

const PRECEDENCE = {
  "=": 1, "+=": 1, "-=": 1, "*=": 1, "/=": 1, "%=": 1, "<<=": 1, ">>=": 1,
  "?:": 2,
  "||": 3, "&&": 4, "|": 5, "^": 6, "&": 7,
  "==": 8, "!=": 8,
  "<": 9, ">": 9, "<=": 9, ">=": 9,
  "<<": 10, ">>": 10,
  "+": 11, "-": 11,
  "*": 12, "/": 12, "%": 12,
};
const UNARY = 13;
const POSTFIX = 14;
const PRIMARY = 15;

export function precedenceOf(node) {
  if (!node) return PRIMARY;
  switch (node.type) {
    case "bin": return PRECEDENCE[node.op] ?? 1;
    case "ternary": return 2;
    case "un":
    case "cast": return UNARY;
    case "incdec": return node.prefix ? UNARY : POSTFIX;
    case "call":
    case "mcall":
    case "index": return POSTFIX;
    case "num": return node.value.startsWith("-") ? UNARY : PRIMARY;
    default: return PRIMARY;
  }
}

const wrap = (text, needed) => (needed ? `(${text})` : text);

export function expr(node) {
  if (!node || node.type === "slot") return "__";
  switch (node.type) {
    case "num": return node.value || "__";
    case "str": return `"${node.value}"`;
    case "char": return `'${node.value}'`;
    case "bool": return node.value ? "true" : "false";
    case "var": return node.name || "__";
    case "bin": {
      const p = PRECEDENCE[node.op] ?? 1;
      const rightAssoc = p === 1;
      const left = expr(node.left);
      const right = expr(node.right);
      const lp = precedenceOf(node.left);
      const rp = precedenceOf(node.right);
      return `${wrap(left, rightAssoc ? lp <= p : lp < p)} ${node.op} ${wrap(right, rightAssoc ? rp < p : rp <= p)}`;
    }
    case "un": {
      const inner = expr(node.expr);
      const needs = precedenceOf(node.expr) < UNARY || (node.op === "-" && inner.startsWith("-")) || (node.op === "&" && inner.startsWith("&"));
      return `${node.op}${wrap(inner, needs)}`;
    }
    case "incdec": {
      const inner = wrap(expr(node.target), precedenceOf(node.target) < POSTFIX);
      return node.prefix ? `${node.op}${inner}` : `${inner}${node.op}`;
    }
    case "cast": return `(${node.vtype})${wrap(expr(node.expr), precedenceOf(node.expr) < UNARY)}`;
    case "call": return `${node.name || "__"}(${node.args.map(expr).join(", ")})`;
    case "mcall": return `${wrap(expr(node.obj), precedenceOf(node.obj) < POSTFIX)}.${node.name || "__"}(${node.args.map(expr).join(", ")})`;
    case "index": return `${wrap(expr(node.obj), precedenceOf(node.obj) < POSTFIX)}[${expr(node.index)}]`;
    case "ternary": {
      const c = wrap(expr(node.cond), precedenceOf(node.cond) <= 2);
      const e = wrap(expr(node.else), precedenceOf(node.else) < 2);
      return `${c} ? ${expr(node.then)} : ${e}`;
    }
    default: return "__";
  }
}

function typeText(vtype) {
  return vtype || "int";
}

function declText(node) {
  let text = `${node.const ? "const " : ""}${typeText(node.vtype)} ${node.name || "__"}`;
  if (node.array) text += `[${node.size ? expr(node.size) : ""}]`;
  if (node.ctor) text += `(${node.ctor.map(expr).join(", ")})`;
  else if (node.list) text += ` = {${node.list.map(expr).join(", ")}}`;
  else if (node.init) text += ` = ${expr(node.init)}`;
  return text;
}

/** One-line text of a simple statement (no ';'), used inside for (...) headers. */
function simpleText(node) {
  if (!node) return "";
  switch (node.type) {
    case "decl": return declText(node);
    case "assign": return `${expr(node.target)} ${node.op} ${expr(node.value)}`;
    case "incr": return node.prefix ? `${node.op}${expr(node.target)}` : `${expr(node.target)}${node.op}`;
    case "exprstmt": return expr(node.expr);
    default: return "";
  }
}

function paramText(p) {
  return `${p.const ? "const " : ""}${typeText(p.vtype)} ${p.ref ? "&" : ""}${p.name || "__"}${p.array ? "[]" : ""}`;
}

class Writer {
  constructor() {
    this.lines = [];
    this.lineMap = {};
  }

  emit(depth, text, node) {
    this.lines.push(`${"    ".repeat(depth)}${text}`);
    if (node?.id && !(node.id in this.lineMap)) this.lineMap[node.id] = this.lines.length;
  }

  mark(node) {
    if (node?.id) this.lineMap[node.id] = this.lines.length;
  }
}

function statements(w, list, depth) {
  (list ?? []).forEach((node) => statement(w, node, depth));
}

function statement(w, node, depth) {
  switch (node.type) {
    case "include": return w.emit(depth, `#include ${node.header || "__"}`, node);
    case "define": return w.emit(depth, `#define ${node.name || "__"} ${expr(node.value)}`, node);
    case "using": return w.emit(depth, `using namespace ${node.ns || "std"};`, node);
    case "comment": {
      const parts = String(node.text ?? "").split("\n");
      parts.forEach((part, i) => w.emit(depth, part ? `// ${part}` : "//", i === 0 ? node : null));
      return undefined;
    }
    case "raw":
    case "manual": return w.emit(depth, node.text ?? "", node);
    case "func": {
      const head = `${typeText(node.ret)} ${node.name || "__"}(${node.params.map(paramText).join(", ")})`;
      if (node.body === null) return w.emit(depth, `${head};`, node);
      w.emit(depth, `${head} {`, node);
      statements(w, node.body, depth + 1);
      return w.emit(depth, "}");
    }
    case "decl": return w.emit(depth, `${declText(node)};`, node);
    case "assign":
    case "incr":
    case "exprstmt": return w.emit(depth, `${simpleText(node)};`, node);
    case "if": {
      node.branches.forEach((branch, i) => {
        w.emit(depth, `${i === 0 ? "if" : "} else if"} (${expr(branch.cond)}) {`, i === 0 ? node : branch);
        if (i > 0) w.mark(branch);
        statements(w, branch.body, depth + 1);
      });
      if (node.orelse) {
        w.emit(depth, "} else {");
        statements(w, node.orelse, depth + 1);
      }
      return w.emit(depth, "}");
    }
    case "while":
      w.emit(depth, `while (${expr(node.cond)}) {`, node);
      statements(w, node.body, depth + 1);
      return w.emit(depth, "}");
    case "dowhile":
      w.emit(depth, "do {", node);
      statements(w, node.body, depth + 1);
      return w.emit(depth, `} while (${expr(node.cond)});`);
    case "for":
    {
      const cond = node.cond ? ` ${expr(node.cond)}` : "";
      const update = node.update ? ` ${simpleText(node.update)}` : "";
      w.emit(depth, `for (${simpleText(node.init)};${cond};${update}) {`, node);
    }
      statements(w, node.body, depth + 1);
      return w.emit(depth, "}");
    case "foreach":
      w.emit(depth, `for (${typeText(node.vtype)} ${node.ref ? "&" : ""}${node.name || "__"} : ${expr(node.iter)}) {`, node);
      statements(w, node.body, depth + 1);
      return w.emit(depth, "}");
    case "return": return w.emit(depth, node.value ? `return ${expr(node.value)};` : "return;", node);
    case "break": return w.emit(depth, "break;", node);
    case "continue": return w.emit(depth, "continue;", node);
    case "printf":
    case "scanf": {
      const args = node.args.map((a) => `, ${expr(a)}`).join("");
      return w.emit(depth, `${node.type}("${node.format ?? ""}"${args});`, node);
    }
    case "cout": {
      const prefix = node.std ? "std::" : "";
      const items = node.items.length ? node.items : [{ type: "slot" }];
      return w.emit(depth, `${prefix}cout${items.map((i) => ` << ${wrap(expr(i), precedenceOf(i) <= 10)}`).join("")};`, node);
    }
    case "cin": {
      const prefix = node.std ? "std::" : "";
      const targets = node.targets.length ? node.targets : [{ type: "slot" }];
      return w.emit(depth, `${prefix}cin${targets.map((i) => ` >> ${wrap(expr(i), precedenceOf(i) <= 10)}`).join("")};`, node);
    }
    default: return undefined;
  }
}

/** Generate code for a program. Returns { code, lineMap }. */
export function generate(program) {
  const w = new Writer();
  const body = program?.body ?? [];
  const isHeader = (type) => ["include", "define", "using"].includes(type);
  // Comments are grouped with the item that follows them
  const kindAt = (i) => {
    let j = i;
    while (j < body.length && body[j].type === "comment") j++;
    return j < body.length ? body[j].type : "comment";
  };
  let prevType = null;
  body.forEach((node, i) => {
    const type = kindAt(i);
    const startsGroup = node.type !== "comment" || body[i - 1]?.type !== "comment";
    // Blank line around functions and between the header (includes) and the rest
    if (prevType && startsGroup && (type === "func" || prevType === "func" || (isHeader(prevType) && !isHeader(type)))) w.lines.push("");
    statement(w, node, 0);
    if (node.type !== "comment") prevType = node.type;
  });
  return { code: `${w.lines.join("\n")}\n`, lineMap: w.lineMap };
}

/** Code text of a single expression (used by tooltips, the tutor and the teacher view). */
export const expressionCode = expr;

/** Code text of a single statement node (first line only for compound ones). */
export function statementCode(node) {
  const w = new Writer();
  statement(w, node, 0);
  return w.lines.join("\n");
}
