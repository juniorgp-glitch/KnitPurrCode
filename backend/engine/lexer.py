"""C / C++ lexer. Mirrors frontend/js/editor/lang/lexer.js token for token."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

PUNCTUATORS = [
    "<<=",
    ">>=",
    "...",
    "++",
    "--",
    "+=",
    "-=",
    "*=",
    "/=",
    "%=",
    "==",
    "!=",
    "<=",
    ">=",
    "&&",
    "||",
    "<<",
    ">>",
    "->",
    "::",
    "+",
    "-",
    "*",
    "/",
    "%",
    "<",
    ">",
    "=",
    "!",
    "&",
    "|",
    "^",
    "~",
    "?",
    ":",
    ";",
    ",",
    ".",
    "(",
    ")",
    "[",
    "]",
    "{",
    "}",
]

_IDENT_START = re.compile(r"[A-Za-z_]")
_IDENT = re.compile(r"[A-Za-z0-9_]")
_DIGIT = re.compile(r"[0-9]")
_CHAR_OK = re.compile(r"^(\\.|\\[0-7]{1,3}|[^\\])$")


class LangError(Exception):
    """Compile-time error with a code the UI translates (errors are never free text)."""

    def __init__(self, code: str, line: int = 0, col: int = 0, **params):
        super().__init__(code)
        self.code = code
        self.line = line
        self.col = col
        self.params = params

    def to_dict(self) -> dict:
        return {"code": self.code, "line": self.line, "col": self.col, "params": self.params}


@dataclass
class Token:
    kind: str
    value: str
    line: int
    col: int
    extra: dict = field(default_factory=dict)


def tokenize(source: str) -> list[Token]:
    src = (source or "").replace("\r\n", "\n").replace("\r", "\n")
    tokens: list[Token] = []
    i = 0
    line = 1
    col = 1
    line_start = True
    n = len(src)

    def advance(count: int = 1) -> None:
        nonlocal i, line, col, line_start
        for _ in range(count):
            if src[i] == "\n":
                line += 1
                col = 1
                line_start = True
            else:
                col += 1
            i += 1

    while i < n:
        ch = src[i]
        if ch in " \t\n\f\v":
            advance()
            continue
        start_line, start_col = line, col

        if ch == "#" and line_start:
            end = src.find("\n", i)
            end = n if end == -1 else end
            tokens.append(Token("pp", src[i:end].strip(), start_line, start_col))
            advance(end - i)
            continue
        line_start = False

        if src.startswith("//", i):
            end = src.find("\n", i)
            end = n if end == -1 else end
            tokens.append(Token("comment", src[i + 2 : end].strip(), start_line, start_col))
            advance(end - i)
            continue
        if src.startswith("/*", i):
            end = src.find("*/", i + 2)
            if end == -1:
                raise LangError("unterminated_comment", start_line, start_col)
            text = re.sub(r"(?m)^\s*\*?\s?", "", src[i + 2 : end]).strip()
            tokens.append(Token("comment", text, start_line, start_col))
            advance(end + 2 - i)
            continue

        if _IDENT_START.match(ch):
            j = i + 1
            while j < n and _IDENT.match(src[j]):
                j += 1
            tokens.append(Token("ident", src[i:j], start_line, start_col))
            advance(j - i)
            continue

        nxt = src[i + 1] if i + 1 < n else ""
        if _DIGIT.match(ch) or (ch == "." and _DIGIT.match(nxt or " ")):
            j = i
            if ch == "0" and nxt in ("x", "X"):
                j += 2
                while j < n and re.match(r"[0-9A-Fa-f]", src[j]):
                    j += 1
            else:
                while j < n and _DIGIT.match(src[j]):
                    j += 1
                after = src[j + 1] if j + 1 < n else ""
                if j < n and src[j] == "." and _DIGIT.match(after or " "):
                    j += 1
                    while j < n and _DIGIT.match(src[j]):
                        j += 1
                elif j < n and src[j] == "." and not re.match(r"[A-Za-z_.]", after or " "):
                    j += 1
                after = src[j + 1] if j + 1 < n else ""
                if j < n and src[j] in "eE" and re.match(r"[0-9+-]", after or " "):
                    j += 2
                    while j < n and _DIGIT.match(src[j]):
                        j += 1
            while j < n and src[j] in "uUlLfF":
                j += 1
            if j < n and _IDENT_START.match(src[j]):
                raise LangError("bad_number", start_line, start_col, text=src[i : j + 1])
            tokens.append(Token("num", src[i:j], start_line, start_col))
            advance(j - i)
            continue

        if ch in "\"'":
            j = i + 1
            while j < n and src[j] != ch:
                if src[j] == "\n":
                    raise LangError("unterminated_string" if ch == '"' else "unterminated_char", start_line, start_col)
                if src[j] == "\\":
                    j += 1
                j += 1
            if j >= n:
                raise LangError("unterminated_string" if ch == '"' else "unterminated_char", start_line, start_col)
            value = src[i + 1 : j]
            if ch == "'" and not _CHAR_OK.match(value):
                raise LangError("bad_char", start_line, start_col, text=value)
            tokens.append(Token("str" if ch == '"' else "char", value, start_line, start_col))
            advance(j + 1 - i)
            continue

        punct = next((p for p in PUNCTUATORS if src.startswith(p, i)), None)
        if punct:
            tokens.append(Token("op", punct, start_line, start_col))
            advance(len(punct))
            continue

        raise LangError("unexpected_char", start_line, start_col, text=ch)

    tokens.append(Token("eof", "", line, col))
    return tokens
