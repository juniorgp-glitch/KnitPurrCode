/**
 * C / C++ parser for the block editor: source code -> AST (the same tree the blocks render).
 * Mirrors backend/engine/parser.py; both must produce identical trees (see tests/engine fixtures).
 * The parser is strict: it reports the first syntax error with its line instead of guessing,
 * so switching from code to blocks never silently drops anything.
 *
 * Empty block slots are written as `__` in code and parsed back to { type: "slot" }.
 */
import { LangError, tokenize } from "./lexer.js";

export { LangError };

export const ASSIGN_OPS = ["=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>="];
const BASE_TYPES = ["int", "float", "double", "char", "bool", "void", "short", "long", "signed", "unsigned", "string", "auto", "size_t", "vector"];
const STATEMENT_KEYWORDS = ["if", "else", "while", "for", "do", "return", "break", "continue", "switch", "case", "default", "goto", "struct", "typedef", "class", "template"];

const BINARY_LEVELS = [
  ["||"],
  ["&&"],
  ["|"],
  ["^"],
  ["&"],
  ["==", "!="],
  ["<", ">", "<=", ">="],
  ["<<", ">>"],
  ["+", "-"],
  ["*", "/", "%"],
];

let nextId = 1;
export const newNodeId = () => `n${(nextId++).toString(36)}`;

class Parser {
  constructor(source, { withIds = true } = {}) {
    this.tokens = tokenize(source);
    this.pos = 0;
    this.withIds = withIds;
  }

  node(type, props, line) {
    const n = { type, ...props };
    if (line != null) n.line = line;
    if (this.withIds) n.id = newNodeId();
    return n;
  }

  // ── token helpers (comments are skipped everywhere except statement lists) ──
  skipComments() {
    while (this.tokens[this.pos].kind === "comment") this.pos++;
  }

  peek(offset = 0) {
    this.skipComments();
    let p = this.pos;
    let seen = 0;
    while (true) {
      const tok = this.tokens[p];
      if (tok.kind !== "comment") {
        if (seen === offset) return tok;
        seen++;
      }
      if (tok.kind === "eof") return tok;
      p++;
    }
  }

  next() {
    this.skipComments();
    return this.tokens[this.pos++];
  }

  is(value, offset = 0) {
    const tok = this.peek(offset);
    return (tok.kind === "op" || tok.kind === "ident") && tok.value === value;
  }

  accept(value) {
    if (this.is(value)) return this.next();
    return null;
  }

  expect(value) {
    const tok = this.peek();
    if (this.is(value)) return this.next();
    // Missing ';' is reported on the line of the previous token, where it belongs
    if (value === ";" && this.pos > 0) {
      const prev = this.prevToken();
      throw new LangError("expected", prev.line, prev.col, { expected: ";", found: tok.value || "EOF" });
    }
    throw new LangError("expected", tok.line, tok.col, { expected: value, found: tok.value || "EOF" });
  }

  prevToken() {
    let p = this.pos - 1;
    while (p > 0 && this.tokens[p].kind === "comment") p--;
    return this.tokens[Math.max(p, 0)];
  }

  expectIdent(what = "name") {
    const tok = this.peek();
    if (tok.kind !== "ident" || BASE_TYPES.includes(tok.value) || STATEMENT_KEYWORDS.includes(tok.value)) {
      throw new LangError("expected", tok.line, tok.col, { expected: what, found: tok.value || "EOF" });
    }
    return this.next();
  }

  // ── types ──
  startsType(offset = 0) {
    const tok = this.peek(offset);
    if (tok.kind !== "ident") return false;
    if (tok.value === "const") return true;
    if (tok.value === "std" && this.is("::", offset + 1)) return ["string", "vector"].includes(this.peek(offset + 2).value);
    return BASE_TYPES.includes(tok.value);
  }

  parseType() {
    let isConst = false;
    if (this.accept("const")) isConst = true;
    let prefix = "";
    if (this.is("std") && this.is("::", 1)) {
      this.next();
      this.next();
      prefix = "std::";
    }
    const tok = this.peek();
    let name;
    if (tok.value === "vector") {
      this.next();
      this.expect("<");
      const inner = this.parseType();
      if (inner.isConst) throw new LangError("unsupported", tok.line, tok.col, { what: "const" });
      // `>>` closes two templates at once: split it
      if (this.is(">>")) {
        this.tokens[this.pos] = { ...this.peek(), value: ">" };
        this.tokens.splice(this.pos, 0, { ...this.peek(), value: ">" });
      }
      this.expect(">");
      name = `${prefix}vector<${inner.name}>`;
    } else if (tok.value === "string" || tok.value === "auto" || tok.value === "size_t" || tok.value === "bool" || tok.value === "void" || tok.value === "float" || tok.value === "double" || tok.value === "char" || tok.value === "int") {
      this.next();
      name = prefix + tok.value;
    } else if (["short", "long", "signed", "unsigned"].includes(tok.value)) {
      const words = [];
      while (["short", "long", "signed", "unsigned", "int", "char", "double"].includes(this.peek().value) && this.peek().kind === "ident") {
        words.push(this.next().value);
      }
      name = normalizeIntType(words);
    } else {
      throw new LangError("expected", tok.line, tok.col, { expected: "type", found: tok.value || "EOF" });
    }
    if (prefix && !name.startsWith("std::")) name = prefix + name;
    if (this.is("*")) {
      const star = this.peek();
      throw new LangError("unsupported", star.line, star.col, { what: "pointers" });
    }
    return { name, isConst };
  }

  // ── program ──
  parseProgram() {
    const body = [];
    while (true) {
      const raw = this.tokens[this.pos];
      if (raw.kind === "eof") break;
      if (raw.kind === "comment") {
        this.pos++;
        body.push(this.node("comment", { text: raw.value }, raw.line));
        continue;
      }
      if (raw.kind === "pp") {
        this.pos++;
        body.push(this.parseDirective(raw));
        continue;
      }
      body.push(...this.parseTopItem());
    }
    return this.node("program", { body });
  }

  parseDirective(tok) {
    const include = tok.value.match(/^#\s*include\s*(<[^>]*>|"[^"]*")\s*$/);
    if (include) return this.node("include", { header: include[1] }, tok.line);
    const define = tok.value.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/);
    if (define) {
      try {
        const sub = new Parser(define[2], { withIds: this.withIds });
        const value = sub.parseExpr();
        if (sub.peek().kind === "eof") return this.node("define", { name: define[1], value }, tok.line);
      } catch {
        // fall through to raw
      }
    }
    return this.node("raw", { text: tok.value }, tok.line);
  }

  parseTopItem() {
    const tok = this.peek();
    if (this.is("using")) {
      this.next();
      this.expect("namespace");
      const ns = this.expectIdent("namespace").value;
      this.expect(";");
      return [this.node("using", { ns }, tok.line)];
    }
    if (!this.startsType()) {
      if (tok.kind === "ident" && ["struct", "class", "typedef", "template"].includes(tok.value)) {
        throw new LangError("unsupported", tok.line, tok.col, { what: tok.value });
      }
      throw new LangError("expected", tok.line, tok.col, { expected: "declaration", found: tok.value || "EOF" });
    }
    const type = this.parseType();
    const nameTok = this.expectIdent();
    if (this.is("(") && !type.isConst && this.looksLikeParams()) return [this.parseFunction(type, nameTok)];
    return this.parseDeclarators(type, nameTok, tok.line);
  }

  looksLikeParams() {
    // After the '(' : ')' or a type means function definition/prototype
    return this.is(")", 1) || this.startsType(1);
  }

  parseFunction(type, nameTok) {
    this.expect("(");
    const params = [];
    if (this.is("void") && this.is(")", 1)) this.next();
    while (!this.is(")")) {
      const ptype = this.parseType();
      const ref = Boolean(this.accept("&"));
      const pname = this.expectIdent("parameter").value;
      let array = false;
      if (this.accept("[")) {
        if (!this.is("]")) this.parseExpr();
        this.expect("]");
        array = true;
      }
      params.push(this.node("param", { vtype: ptype.name, name: pname, ref, array, const: ptype.isConst }));
      if (!this.accept(",")) break;
    }
    this.expect(")");
    if (this.accept(";")) return this.node("func", { ret: type.name, name: nameTok.value, params, body: null }, nameTok.line);
    const body = this.parseBlock();
    return this.node("func", { ret: type.name, name: nameTok.value, params, body }, nameTok.line);
  }

  parseDeclarators(type, firstName, line) {
    const decls = [];
    let nameTok = firstName;
    while (true) {
      decls.push(this.parseDeclRest(type, nameTok, line));
      if (!this.accept(",")) break;
      nameTok = this.expectIdent();
    }
    this.expect(";");
    return decls;
  }

  parseDeclRest(type, nameTok, line) {
    const decl = { vtype: type.name, name: nameTok.value, const: type.isConst, array: false, size: null, init: null, list: null, ctor: null };
    if (this.accept("[")) {
      decl.array = true;
      decl.size = this.is("]") ? null : this.parseExpr();
      this.expect("]");
      if (this.is("[")) {
        const t = this.peek();
        throw new LangError("unsupported", t.line, t.col, { what: "2D arrays" });
      }
    }
    if (this.is("(") && !decl.array) {
      this.next();
      decl.ctor = this.parseArgs(")");
    } else if (this.accept("=")) {
      if (this.is("{")) {
        this.next();
        decl.list = this.parseArgs("}");
      } else {
        decl.init = this.parseExpr();
      }
    } else if (this.is("{")) {
      this.next();
      decl.list = this.parseArgs("}");
    }
    return this.node("decl", decl, line ?? nameTok.line);
  }

  parseArgs(close) {
    const args = [];
    while (!this.is(close)) {
      args.push(this.parseExpr());
      if (!this.accept(",")) break;
    }
    this.expect(close);
    return args;
  }

  // ── statements ──
  parseBlock() {
    this.expect("{");
    const body = [];
    while (true) {
      const raw = this.tokens[this.pos];
      if (raw.kind === "comment") {
        this.pos++;
        body.push(this.node("comment", { text: raw.value }, raw.line));
        continue;
      }
      if (raw.kind === "eof") throw new LangError("expected", raw.line, raw.col, { expected: "}", found: "EOF" });
      if (this.is("}")) break;
      body.push(...this.parseStatement());
    }
    this.expect("}");
    return body;
  }

  /** Body of if/while/for: a { block } or a single statement. */
  parseBody() {
    if (this.is("{")) return this.parseBlock();
    return this.parseStatement();
  }

  parseStatement() {
    const raw = this.tokens[this.pos];
    if (raw.kind === "pp") {
      this.pos++;
      return [this.node("raw", { text: raw.value }, raw.line)];
    }
    const tok = this.peek();
    const line = tok.line;
    if (tok.kind === "op" && tok.value === "{") {
      return this.parseBlock(); // bare block: flattened
    }
    if (tok.kind === "op" && tok.value === ";") {
      this.next();
      return [];
    }
    if (tok.kind === "ident") {
      switch (tok.value) {
        case "if": return [this.parseIf()];
        case "while": {
          this.next();
          this.expect("(");
          const cond = this.parseExpr();
          this.expect(")");
          return [this.node("while", { cond, body: this.parseBody() }, line)];
        }
        case "do": {
          this.next();
          const body = this.parseBody();
          this.expect("while");
          this.expect("(");
          const cond = this.parseExpr();
          this.expect(")");
          this.expect(";");
          return [this.node("dowhile", { body, cond }, line)];
        }
        case "for": return [this.parseFor()];
        case "return": {
          this.next();
          const value = this.is(";") ? null : this.parseExpr();
          this.expect(";");
          return [this.node("return", { value }, line)];
        }
        case "break":
        case "continue":
          this.next();
          this.expect(";");
          return [this.node(tok.value, {}, line)];
        case "else":
          throw new LangError("else_without_if", tok.line, tok.col);
        case "switch":
        case "goto":
        case "struct":
        case "typedef":
        case "class":
          throw new LangError("unsupported", tok.line, tok.col, { what: tok.value });
        case "using": {
          const [node] = this.parseTopItem();
          return [node];
        }
        default:
          break;
      }
      if (this.startsType()) {
        const type = this.parseType();
        const nameTok = this.expectIdent();
        return this.parseDeclarators(type, nameTok, line);
      }
      const special = this.parseConsole(line);
      if (special) return [special];
    }
    const stmt = this.simpleStatement(line);
    this.expect(";");
    return [stmt];
  }

  /** printf / scanf with a literal format, cout << … and cin >> … */
  parseConsole(line) {
    const std = this.is("std") && this.is("::", 1);
    const at = std ? 2 : 0;
    const name = this.peek(at).value;
    if (!std && (name === "printf" || name === "scanf") && this.is("(", 1) && this.peek(2).kind === "str") {
      this.next();
      this.next();
      let format = this.next().value;
      while (this.peek().kind === "str") format += this.next().value;
      const args = [];
      while (this.accept(",")) args.push(this.parseExpr());
      this.expect(")");
      this.expect(";");
      return this.node(name, { format, args }, line);
    }
    if ((name === "cout" && this.is("<<", at + 1)) || (name === "cin" && this.is(">>", at + 1))) {
      if (std) {
        this.next();
        this.next();
      }
      this.next();
      const op = name === "cout" ? "<<" : ">>";
      const items = [];
      while (this.accept(op)) items.push(this.parseBinary(BINARY_LEVELS.findIndex((l) => l.includes("+"))));
      this.expect(";");
      return name === "cout" ? this.node("cout", { items, std }, line) : this.node("cin", { targets: items, std }, line);
    }
    return null;
  }

  /** Assignment, ++/-- or expression (no trailing ';'): used by statements and for headers. */
  simpleStatement(line) {
    const expr = this.parseExpr();
    if (expr.type === "bin" && ASSIGN_OPS.includes(expr.op)) {
      return this.node("assign", { target: expr.left, op: expr.op, value: expr.right }, line);
    }
    if (expr.type === "incdec") return this.node("incr", { target: expr.target, op: expr.op, prefix: expr.prefix }, line);
    return this.node("exprstmt", { expr }, line);
  }

  parseIf() {
    const line = this.next().line;
    this.expect("(");
    const branches = [];
    const cond = this.parseExpr();
    this.expect(")");
    branches.push(this.node("branch", { cond, body: this.parseBody() }));
    let orelse = null;
    while (this.is("else")) {
      this.next();
      if (this.is("if")) {
        this.next();
        this.expect("(");
        const c = this.parseExpr();
        this.expect(")");
        branches.push(this.node("branch", { cond: c, body: this.parseBody() }));
      } else {
        orelse = this.parseBody();
        break;
      }
    }
    return this.node("if", { branches, orelse }, line);
  }

  parseFor() {
    const line = this.next().line;
    this.expect("(");
    // Range-based for (C++): for (int x : v)
    if (this.startsType()) {
      const save = this.pos;
      const type = this.parseType();
      const ref = Boolean(this.accept("&"));
      const nameTok = this.expectIdent();
      if (this.accept(":")) {
        const iter = this.parseExpr();
        this.expect(")");
        return this.node("foreach", { vtype: type.name, ref, name: nameTok.value, iter, body: this.parseBody() }, line);
      }
      this.pos = save;
    }
    let init = null;
    if (!this.is(";")) {
      if (this.startsType()) {
        const type = this.parseType();
        const nameTok = this.expectIdent();
        init = this.parseDeclRest(type, nameTok, line);
        if (this.is(",")) {
          const t = this.peek();
          throw new LangError("unsupported", t.line, t.col, { what: "for_multi" });
        }
      } else {
        init = this.simpleStatement(line);
      }
    }
    this.expect(";");
    const cond = this.is(";") ? null : this.parseExpr();
    this.expect(";");
    const update = this.is(")") ? null : this.simpleStatement(line);
    if (this.is(",")) {
      const t = this.peek();
      throw new LangError("unsupported", t.line, t.col, { what: "for_multi" });
    }
    this.expect(")");
    return this.node("for", { init, cond, update, body: this.parseBody() }, line);
  }

  // ── expressions ──
  parseExpr() {
    const left = this.parseTernary();
    const tok = this.peek();
    if (tok.kind === "op" && ASSIGN_OPS.includes(tok.value)) {
      this.next();
      const right = this.parseExpr();
      return this.node("bin", { op: tok.value, left, right });
    }
    return left;
  }

  parseTernary() {
    const cond = this.parseBinary(0);
    if (this.accept("?")) {
      const then = this.parseExpr();
      this.expect(":");
      const otherwise = this.parseTernary();
      return this.node("ternary", { cond, then, else: otherwise });
    }
    return cond;
  }

  parseBinary(level) {
    if (level >= BINARY_LEVELS.length) return this.parseUnary();
    let left = this.parseBinary(level + 1);
    while (true) {
      const tok = this.peek();
      if (tok.kind === "op" && BINARY_LEVELS[level].includes(tok.value)) {
        this.next();
        const right = this.parseBinary(level + 1);
        left = this.node("bin", { op: tok.value, left, right });
      } else {
        return left;
      }
    }
  }

  parseUnary() {
    const tok = this.peek();
    if (tok.kind === "op") {
      if (["-", "+", "!", "~", "&"].includes(tok.value)) {
        this.next();
        const expr = this.parseUnary();
        // Negative number literals stay literals so blocks show "-3", not "-(3)"
        if (tok.value === "-" && expr.type === "num" && !expr.value.startsWith("-")) return { ...expr, value: `-${expr.value}` };
        return this.node("un", { op: tok.value, expr });
      }
      if (tok.value === "++" || tok.value === "--") {
        this.next();
        return this.node("incdec", { op: tok.value, prefix: true, target: this.parseUnary() });
      }
      if (tok.value === "*") throw new LangError("unsupported", tok.line, tok.col, { what: "pointers" });
      if (tok.value === "(" && this.startsType(1) && !this.is("std", 1)) {
        this.next();
        const type = this.parseType();
        this.expect(")");
        return this.node("cast", { vtype: type.name, expr: this.parseUnary() });
      }
    }
    return this.parsePostfix(this.parsePrimary());
  }

  parsePostfix(expr) {
    while (true) {
      const tok = this.peek();
      if (tok.kind !== "op") return expr;
      if (tok.value === "(" && expr.type === "var") {
        this.next();
        expr = this.node("call", { name: expr.name, args: this.parseArgs(")") }, expr.line);
      } else if (tok.value === "[") {
        this.next();
        const index = this.parseExpr();
        this.expect("]");
        expr = this.node("index", { obj: expr, index });
      } else if (tok.value === ".") {
        this.next();
        const name = this.expectIdent("member").value;
        if (!this.is("(")) {
          const t = this.peek();
          throw new LangError("unsupported", t.line, t.col, { what: "members" });
        }
        this.next();
        expr = this.node("mcall", { obj: expr, name, args: this.parseArgs(")") });
      } else if (tok.value === "++" || tok.value === "--") {
        this.next();
        expr = this.node("incdec", { op: tok.value, prefix: false, target: expr });
      } else if (tok.value === "->") {
        throw new LangError("unsupported", tok.line, tok.col, { what: "pointers" });
      } else {
        return expr;
      }
    }
  }

  parsePrimary() {
    const tok = this.next();
    switch (tok.kind) {
      case "num":
        return this.node("num", { value: tok.value });
      case "str": {
        let value = tok.value;
        while (this.peek().kind === "str") value += this.next().value;
        return this.node("str", { value });
      }
      case "char":
        return this.node("char", { value: tok.value });
      case "ident": {
        if (tok.value === "true" || tok.value === "false") return this.node("bool", { value: tok.value === "true" });
        if (tok.value === "__") return this.node("slot", {});
        if (STATEMENT_KEYWORDS.includes(tok.value) || (BASE_TYPES.includes(tok.value) && tok.value !== "string")) {
          throw new LangError("expected", tok.line, tok.col, { expected: "value", found: tok.value });
        }
        let name = tok.value;
        if (name === "std" && this.is("::")) {
          this.next();
          name = `std::${this.expectIdent().value}`;
        }
        return this.node("var", { name }, tok.line);
      }
      case "op":
        if (tok.value === "(") {
          const expr = this.parseExpr();
          this.expect(")");
          return expr;
        }
        throw new LangError("expected", tok.line, tok.col, { expected: "value", found: tok.value });
      default:
        throw new LangError("expected", tok.line, tok.col, { expected: "value", found: tok.value || "EOF" });
    }
  }
}

function normalizeIntType(words) {
  const count = (w) => words.filter((x) => x === w).length;
  const unsigned = words.includes("unsigned");
  let base;
  if (words.includes("char")) base = "char";
  else if (words.includes("double")) base = "long double";
  else if (count("long") >= 2) base = "long long";
  else if (count("long") === 1) base = "long";
  else if (words.includes("short")) base = "short";
  else base = "int";
  return unsigned ? `unsigned ${base}` : base;
}

/** Parse a whole program. Throws LangError { code, line, col, params } on syntax errors. */
export function parseProgram(source, options) {
  return new Parser(source, options).parseProgram();
}

/** Parse a single expression typed into a block slot (e.g. "n % 2 == 0"). */
export function parseExpression(source, options) {
  const parser = new Parser(source, options);
  const expr = parser.parseExpr();
  const rest = parser.peek();
  if (rest.kind !== "eof") throw new LangError("expected", rest.line, rest.col, { expected: "EOF", found: rest.value });
  return expr;
}

/** Parse statements typed into a manual code gap (e.g. "x = x * 2;"). */
export function parseStatements(source, options) {
  const parser = new Parser(`{${source}\n}`, options);
  return parser.parseBlock();
}
