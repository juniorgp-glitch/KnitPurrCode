/**
 * Block palette, following the design sheet (foto_estilo_code_bloques):
 * Datos, Condicionales, Bucles, Funciones, Operadores, Librerías, Consola.
 * Templates are written as code and parsed, so a palette block is exactly the AST the
 * code view would produce for the same text.
 */
import { parseExpression, parseProgram, parseStatements } from "../lang/parser.js";

export const CATEGORIES = [
  { id: "data", color: "#6BCCF0", ink: "dark" },
  { id: "cond", color: "#C586C0", ink: "dark" },
  { id: "loop", color: "#FEC3E0", ink: "dark" },
  { id: "func", color: "#D5C270", ink: "dark" },
  { id: "op", color: "#B9FF90", ink: "dark" },
  { id: "lib", color: "#1E7830", ink: "light" },
  { id: "io", color: "#B65D3A", ink: "light" },
  { id: "misc", color: "#A9A39B", ink: "dark" },
];

/** Category of each node type (decides its colour). */
export function categoryOf(node) {
  switch (node.type) {
    case "list":
    case "prop":
    case "decl":
    case "assign":
    case "incr":
    case "define":
    case "var":
    case "index":
    case "num":
    case "str":
    case "char":
    case "bool":
      return node.type === "define" ? "data" : "data";
    case "if":
    case "branch":
      return "cond";
    case "while":
    case "dowhile":
    case "for":
    case "foreach":
    case "forrange":
    case "break":
    case "continue":
      return "loop";
    case "func":
    case "return":
    case "call":
    case "mcall":
    case "param":
      return "func";
    case "bin":
    case "un":
    case "cast":
    case "ternary":
    case "incdec":
      return "op";
    case "include":
    case "using":
      return "lib";
    case "print":
    case "printf":
    case "scanf":
    case "cout":
    case "cin":
      return "io";
    case "exprstmt":
      return node.expr ? categoryOf(node.expr) : "func";
    default:
      return "misc";
  }
}

export const C_TYPES = ["int", "float", "double", "char", "long", "long long", "short", "unsigned int", "bool", "void"];
export const CPP_TYPES = ["int", "float", "double", "char", "bool", "string", "long", "long long", "short", "unsigned int", "auto", "void"];
export const VECTOR_TYPES = ["vector<int>", "vector<double>", "vector<char>", "vector<string>", "vector<bool>"];

export function typesFor(lang, { allowVoid = false, current = null } = {}) {
  const base = (lang === "cpp" ? [...CPP_TYPES, ...VECTOR_TYPES] : C_TYPES).filter((t) => allowVoid || t !== "void");
  if (current && !base.includes(current)) base.unshift(current);
  return base;
}

export const ASSIGN_OPERATORS = ["=", "+=", "-=", "*=", "/=", "%="];
export const BINARY_OPERATORS = {
  arith: ["+", "-", "*", "/", "%"],
  compare: [">", "<", ">=", "<=", "==", "!="],
  logic: ["&&", "||"],
};

export function operatorGroup(op) {
  return Object.values(BINARY_OPERATORS).find((g) => g.includes(op)) ?? [op];
}

export const C_HEADERS = ["<stdio.h>", "<stdlib.h>", "<string.h>", "<math.h>", "<ctype.h>", "<stdbool.h>", "<limits.h>", "<time.h>"];
export const CPP_HEADERS = ["<iostream>", "<string>", "<vector>", "<algorithm>", "<cmath>", "<iomanip>", "<numeric>", "<cstdio>", "<cstdlib>", "<cstring>", "<cctype>", "<climits>"];

const stmt = (code) => () => parseStatements(code);
const top = (code) => () => parseProgram(code).body;
const exp = (code) => () => [parseExpression(code)];

/**
 * Palette items. `kind` tells where it can be dropped: "top" (outside functions),
 * "stmt" (inside a function body), "both" or "expr" (into a hollow slot).
 */
function items(lang) {
  const cpp = lang === "cpp";
  return {
    data: [
      { id: "var", kind: "both", make: stmt("int x = __;") },
      { id: "const", kind: "both", make: stmt("const int MAX = __;") },
      { id: "define", kind: "top", make: top("#define N __") },
      { id: "array", kind: "both", make: stmt("int v[__] = {__};") },
      ...(cpp ? [{ id: "vector", kind: "stmt", make: stmt("vector<int> v;") }, { id: "string", kind: "both", make: stmt('string texto = "";') }] : []),
      { id: "assign", kind: "stmt", make: stmt("x = __;") },
      { id: "incr", kind: "stmt", make: stmt("x++;") },
      { id: "varRef", kind: "expr", make: exp("x") },
      { id: "indexRef", kind: "expr", make: exp("v[__]") },
    ],
    cond: [
      { id: "if", kind: "stmt", make: stmt("if (__) {\n}") },
      { id: "ifElse", kind: "stmt", make: stmt("if (__) {\n} else {\n}") },
      { id: "ifElseIf", kind: "stmt", make: stmt("if (__) {\n} else if (__) {\n} else {\n}") },
    ],
    loop: [
      { id: "while", kind: "stmt", make: stmt("while (__) {\n}") },
      { id: "for", kind: "stmt", make: stmt("for (int i = 0; i < __; i++) {\n}") },
      { id: "dowhile", kind: "stmt", make: stmt("do {\n} while (__);") },
      ...(cpp ? [{ id: "foreach", kind: "stmt", make: stmt("for (int x : __) {\n}") }] : []),
      { id: "break", kind: "stmt", make: stmt("break;") },
      { id: "continue", kind: "stmt", make: stmt("continue;") },
    ],
    func: [
      { id: "main", kind: "top", make: top("int main() {\n    return 0;\n}") },
      { id: "function", kind: "top", make: top("int funcion(int a) {\n    return __;\n}") },
      { id: "procedure", kind: "top", make: top("void procedimiento() {\n}") },
      { id: "return", kind: "stmt", make: stmt("return __;") },
      { id: "callStmt", kind: "stmt", make: stmt("funcion(__);") },
      { id: "callRef", kind: "expr", make: exp("funcion(__)") },
      ...(cpp
        ? [
            { id: "methodStmt", kind: "stmt", make: stmt("v.push_back(__);") },
            { id: "methodRef", kind: "expr", make: exp("v.size()") },
          ]
        : []),
    ],
    op: [
      ...["+", "-", "*", "/", "%"].map((op) => ({ id: `op${op}`, tip: "opArith", op, kind: "expr", make: exp(`__ ${op} __`) })),
      ...[">", "<", ">=", "<=", "==", "!="].map((op) => ({ id: `op${op}`, tip: "opCompare", op, kind: "expr", make: exp(`__ ${op} __`) })),
      { id: "op&&", tip: "opAnd", op: "&&", kind: "expr", make: exp("__ && __") },
      { id: "op||", tip: "opOr", op: "||", kind: "expr", make: exp("__ || __") },
      { id: "op!", tip: "opNot", op: "!", kind: "expr", make: exp("!__") },
      { id: "cast", kind: "expr", make: exp("(int)__") },
      { id: "ternary", kind: "expr", make: exp("__ ? __ : __") },
    ],
    lib: [
      { id: "include", kind: "top", make: top(cpp ? "#include <iostream>" : "#include <stdio.h>") },
      ...(cpp ? [{ id: "using", kind: "top", make: top("using namespace std;") }] : []),
    ],
    io: cpp
      ? [
          { id: "cout", kind: "stmt", make: stmt("cout << __ << endl;") },
          { id: "cin", kind: "stmt", make: stmt("cin >> __;") },
          { id: "getline", kind: "stmt", make: stmt("getline(cin, texto);") },
          { id: "endl", kind: "expr", make: exp("endl") },
          { id: "printf", kind: "stmt", make: stmt('printf("%d\\n", __);') },
        ]
      : [
          { id: "printf", kind: "stmt", make: stmt('printf("Hola\\n");') },
          { id: "printfArg", kind: "stmt", make: stmt('printf("%d\\n", __);') },
          { id: "scanf", kind: "stmt", make: stmt('scanf("%d", &__);') },
        ],
    misc: [
      { id: "comment", kind: "both", make: () => [{ type: "comment", text: "" }] },
      { id: "manual", kind: "stmt", make: () => [{ type: "manual", text: "" }] },
    ],
  };
}

export function paletteFor(lang) {
  const all = lang === "py" || lang === "js" ? dynItems(lang) : items(lang);
  return CATEGORIES.map((c) => ({ ...c, items: all[c.id] ?? [] })).filter((c) => c.items.length);
}

// ── Python and JavaScript palettes (same families and colours, built as blocks directly) ──
const V = (name) => ({ type: "var", name });
const NUM = (value) => ({ type: "num", value: String(value) });
const S = (value) => ({ type: "str", value });
const SL = () => ({ type: "slot" });
const CALL = (name, args = []) => ({ type: "call", name, args });
const MCALL = (obj, name, args = []) => ({ type: "mcall", obj, name, args });
const BIN = (op, left = SL(), right = SL()) => ({ type: "bin", op, left, right });
const one = (node) => () => [node];
const ex = (node) => () => [node];

function dynItems(lang) {
  const py = lang === "py";
  const decl = (name, init, isConst = false) => ({ type: "decl", vtype: "auto", name, init, const: isConst });
  const branch = (cond) => ({ type: "branch", cond, body: [] });
  const func = (name, params) => ({ type: "func", ret: "auto", name, params: params.map((p) => ({ type: "param", vtype: "auto", name: p, ref: false, array: false, const: false })), body: [{ type: "return", value: SL() }] });
  return {
    data: [
      { id: "dynVar", kind: "stmt", make: one(decl("x", NUM(0))) },
      ...(py ? [] : [{ id: "dynConst", kind: "stmt", make: one(decl("MAX", NUM(10), true)) }]),
      { id: "dynList", kind: "stmt", make: one(decl("lista", { type: "list", items: [NUM(1), NUM(2), NUM(3)] })) },
      { id: "assign", kind: "stmt", make: one({ type: "assign", target: V("x"), op: "=", value: SL() }) },
      { id: "assignAdd", tip: "assign", kind: "stmt", make: one({ type: "assign", target: V("x"), op: "+=", value: NUM(1) }) },
      { id: "var", tip: "varRef", kind: "expr", make: ex(V("x")) },
      { id: "dynText", kind: "expr", make: ex(S("texto")) },
      { id: "index", tip: "indexRef", kind: "expr", make: ex({ type: "index", obj: V("lista"), index: NUM(0) }) },
    ],
    cond: [
      { id: "if", kind: "stmt", make: one({ type: "if", branches: [branch(SL())], orelse: null }) },
      { id: "ifElse", kind: "stmt", make: one({ type: "if", branches: [branch(SL())], orelse: [] }) },
      { id: "ifElseIf", kind: "stmt", make: one({ type: "if", branches: [branch(SL()), branch(SL())], orelse: [] }) },
    ],
    loop: [
      ...(py
        ? [{ id: "dynRange", kind: "stmt", make: one({ type: "forrange", name: "i", start: NUM(0), stop: NUM(10), step: NUM(1), body: [] }) }]
        : [{ id: "for", kind: "stmt", make: one({ type: "for", init: decl("i", NUM(0)), cond: BIN("<", V("i"), NUM(10)), update: { type: "incr", target: V("i"), op: "++", prefix: false }, body: [] }) }]),
      { id: "while", kind: "stmt", make: one({ type: "while", cond: SL(), body: [] }) },
      { id: "dynForEach", kind: "stmt", make: one({ type: "foreach", vtype: "auto", ref: false, name: "x", iter: V("lista"), body: [] }) },
      { id: "break", kind: "stmt", make: one({ type: "break" }) },
    ],
    func: [
      { id: "dynFunc", kind: "both", make: one(func("funcion", ["a"])) },
      { id: "return", kind: "stmt", make: one({ type: "return", value: SL() }) },
      { id: "call", tip: "callRef", kind: "expr", make: ex(CALL("funcion", [SL()])) },
      { id: "dynLen", kind: "expr", make: ex(py ? CALL("len", [V("lista")]) : { type: "prop", obj: V("lista"), name: "length" }) },
      { id: "dynAppend", kind: "stmt", make: one({ type: "exprstmt", expr: MCALL(V("lista"), py ? "append" : "push", [SL()]) }) },
    ],
    op: [
      ...["+", "-", "*", "/", "%"].map((op) => ({ id: `op${op}`, tip: "opArith", op, kind: "expr", make: ex(BIN(op)) })),
      ...(py ? [{ id: "op//", tip: "opFloor", op: "//", kind: "expr", make: ex(BIN("//")) }] : []),
      ...["==", "!=", "<", ">", "<=", ">="].map((op) => ({ id: `op${op}`, tip: "opCompare", op, kind: "expr", make: ex(BIN(op)) })),
      ...["&&", "||"].map((op) => ({ id: `op${op}`, tip: op === "&&" ? "opAnd" : "opOr", op: py ? (op === "&&" ? "and" : "or") : op, kind: "expr", make: ex(BIN(op)) })),
      { id: "opNot", tip: "opNot", op: py ? "not" : "!", kind: "expr", make: ex({ type: "un", op: "!", expr: SL() }) },
    ],
    io: [
      { id: "dynPrint", kind: "stmt", make: one({ type: "print", items: [S("Hola")], sep: null, end: null }) },
      { id: "dynPrintVar", kind: "stmt", make: one({ type: "print", items: [S("Valor:"), V("x")], sep: null, end: null }) },
      { id: "dynInput", kind: "expr", make: ex(py ? CALL("input") : CALL("prompt")) },
      { id: "dynInputNum", kind: "expr", make: ex(py ? CALL("int", [CALL("input")]) : CALL("Number", [CALL("prompt")])) },
    ],
    misc: [{ id: "comment", kind: "both", make: () => [{ type: "comment", text: "" }] }],
  };
}