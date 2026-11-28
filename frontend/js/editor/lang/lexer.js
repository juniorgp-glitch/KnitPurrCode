/**
 * C / C++ lexer for the block editor (mirrors backend/engine/lexer.py token for token).
 * Produces { kind, value, line, col } tokens. Kinds: ident, num, str, char, op, pp, comment, eof.
 * Comments and preprocessor lines are kept as tokens so they can become blocks.
 */

const PUNCTUATORS = [
  "<<=", ">>=", "...",
  "++", "--", "+=", "-=", "*=", "/=", "%=", "==", "!=", "<=", ">=", "&&", "||", "<<", ">>", "->", "::",
  "+", "-", "*", "/", "%", "<", ">", "=", "!", "&", "|", "^", "~", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}",
];

export class LangError extends Error {
  constructor(code, line, col, params = {}) {
    super(code);
    this.code = code;
    this.line = line;
    this.col = col;
    this.params = params;
  }
}

export function tokenize(source) {
  const src = String(source ?? "").replace(/\r\n?/g, "\n");
  const tokens = [];
  let i = 0;
  let line = 1;
  let col = 1;
  let lineStart = true; // only whitespace seen so far on this line

  const advance = (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (src[i] === "\n") {
        line++;
        col = 1;
        lineStart = true;
      } else {
        col++;
      }
      i++;
    }
  };

  while (i < src.length) {
    const ch = src[i];

    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\f" || ch === "\v") {
      advance();
      continue;
    }

    const startLine = line;
    const startCol = col;

    // Preprocessor directive: whole line
    if (ch === "#" && lineStart) {
      let end = src.indexOf("\n", i);
      if (end === -1) end = src.length;
      const text = src.slice(i, end).trim();
      tokens.push({ kind: "pp", value: text, line: startLine, col: startCol });
      advance(end - i);
      continue;
    }
    lineStart = false;

    // Comments
    if (ch === "/" && src[i + 1] === "/") {
      let end = src.indexOf("\n", i);
      if (end === -1) end = src.length;
      tokens.push({ kind: "comment", value: src.slice(i + 2, end).trim(), line: startLine, col: startCol });
      advance(end - i);
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end === -1) throw new LangError("unterminated_comment", startLine, startCol);
      const text = src.slice(i + 2, end).replace(/^\s*\*?\s?/gm, "").trim();
      tokens.push({ kind: "comment", value: text, line: startLine, col: startCol });
      advance(end + 2 - i);
      continue;
    }

    // Identifiers / keywords
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      tokens.push({ kind: "ident", value: src.slice(i, j), line: startLine, col: startCol });
      advance(j - i);
      continue;
    }

    // Numbers: 12, 3.5, .5, 1e3, 0x1F, 10u, 2.5f, 10LL
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      let j = i;
      if (ch === "0" && /[xX]/.test(src[i + 1] ?? "")) {
        j += 2;
        while (j < src.length && /[0-9A-Fa-f]/.test(src[j])) j++;
      } else {
        while (j < src.length && /[0-9]/.test(src[j])) j++;
        if (src[j] === "." && /[0-9]/.test(src[j + 1] ?? "")) {
          j++;
          while (j < src.length && /[0-9]/.test(src[j])) j++;
        } else if (src[j] === "." && !/[A-Za-z_.]/.test(src[j + 1] ?? "")) {
          j++; // "3." is a valid double literal
        }
        if (/[eE]/.test(src[j] ?? "") && /[0-9+-]/.test(src[j + 1] ?? "")) {
          j += 2;
          while (j < src.length && /[0-9]/.test(src[j])) j++;
        }
      }
      while (j < src.length && /[uUlLfF]/.test(src[j])) j++;
      if (/[A-Za-z_]/.test(src[j] ?? "")) throw new LangError("bad_number", startLine, startCol, { text: src.slice(i, j + 1) });
      tokens.push({ kind: "num", value: src.slice(i, j), line: startLine, col: startCol });
      advance(j - i);
      continue;
    }

    // String / char literals (value keeps escapes exactly as written)
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== ch) {
        if (src[j] === "\n") throw new LangError(ch === '"' ? "unterminated_string" : "unterminated_char", startLine, startCol);
        if (src[j] === "\\") j++;
        j++;
      }
      if (j >= src.length) throw new LangError(ch === '"' ? "unterminated_string" : "unterminated_char", startLine, startCol);
      const value = src.slice(i + 1, j);
      if (ch === "'" && !/^(\\.|\\[0-7]{1,3}|[^\\])$/.test(value)) throw new LangError("bad_char", startLine, startCol, { text: value });
      tokens.push({ kind: ch === '"' ? "str" : "char", value, line: startLine, col: startCol });
      advance(j + 1 - i);
      continue;
    }

    const punct = PUNCTUATORS.find((p) => src.startsWith(p, i));
    if (punct) {
      tokens.push({ kind: "op", value: punct, line: startLine, col: startCol });
      advance(punct.length);
      continue;
    }

    throw new LangError("unexpected_char", startLine, startCol, { text: ch });
  }

  tokens.push({ kind: "eof", value: "", line, col });
  return tokens;
}
