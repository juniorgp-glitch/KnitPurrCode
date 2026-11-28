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
  const all = items(lang);
  return CATEGORIES.map((c) => ({ ...c, items: all[c.id] ?? [] })).filter((c) => c.items.length);
}
