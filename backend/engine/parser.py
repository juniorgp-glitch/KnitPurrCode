"""C / C++ parser: source -> AST (plain dicts). Mirrors frontend/js/editor/lang/parser.js.

The server never trusts a tree sent by the browser: it always re-parses the code text.
"""

from __future__ import annotations

import re

from backend.engine.lexer import LangError, Token, tokenize

ASSIGN_OPS = ["=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>="]
BASE_TYPES = [
    "int",
    "float",
    "double",
    "char",
    "bool",
    "void",
    "short",
    "long",
    "signed",
    "unsigned",
    "string",
    "auto",
    "size_t",
    "vector",
]
STATEMENT_KEYWORDS = [
    "if",
    "else",
    "while",
    "for",
    "do",
    "return",
    "break",
    "continue",
    "switch",
    "case",
    "default",
    "goto",
    "struct",
    "typedef",
    "class",
    "template",
]
BINARY_LEVELS = [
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
]
ADDITIVE_LEVEL = 8


def _node(type_: str, line: int | None = None, **props) -> dict:
    node = {"type": type_, **props}
    if line is not None:
        node["line"] = line
    return node


def normalize_int_type(words: list[str]) -> str:
    unsigned = "unsigned" in words
    longs = words.count("long")
    if "char" in words:
        base = "char"
    elif "double" in words:
        base = "long double"
    elif longs >= 2:
        base = "long long"
    elif longs == 1:
        base = "long"
    elif "short" in words:
        base = "short"
    else:
        base = "int"
    return f"unsigned {base}" if unsigned else base


class Parser:
    def __init__(self, source: str):
        self.tokens: list[Token] = tokenize(source)
        self.pos = 0

    # ── token helpers ──
    def skip_comments(self) -> None:
        while self.tokens[self.pos].kind == "comment":
            self.pos += 1

    def peek(self, offset: int = 0) -> Token:
        self.skip_comments()
        p = self.pos
        seen = 0
        while True:
            tok = self.tokens[p]
            if tok.kind != "comment":
                if seen == offset:
                    return tok
                seen += 1
            if tok.kind == "eof":
                return tok
            p += 1

    def next(self) -> Token:
        self.skip_comments()
        tok = self.tokens[self.pos]
        self.pos += 1
        return tok

    def is_(self, value: str, offset: int = 0) -> bool:
        tok = self.peek(offset)
        return tok.kind in ("op", "ident") and tok.value == value

    def accept(self, value: str) -> Token | None:
        return self.next() if self.is_(value) else None

    def prev_token(self) -> Token:
        p = self.pos - 1
        while p > 0 and self.tokens[p].kind == "comment":
            p -= 1
        return self.tokens[max(p, 0)]

    def expect(self, value: str) -> Token:
        tok = self.peek()
        if self.is_(value):
            return self.next()
        if value == ";" and self.pos > 0:
            prev = self.prev_token()
            raise LangError("expected", prev.line, prev.col, expected=";", found=tok.value or "EOF")
        raise LangError("expected", tok.line, tok.col, expected=value, found=tok.value or "EOF")

    def expect_ident(self, what: str = "name") -> Token:
        tok = self.peek()
        if tok.kind != "ident" or tok.value in BASE_TYPES or tok.value in STATEMENT_KEYWORDS:
            raise LangError("expected", tok.line, tok.col, expected=what, found=tok.value or "EOF")
        return self.next()

    # ── types ──
    def starts_type(self, offset: int = 0) -> bool:
        tok = self.peek(offset)
        if tok.kind != "ident":
            return False
        if tok.value == "const":
            return True
        if tok.value == "std" and self.is_("::", offset + 1):
            return self.peek(offset + 2).value in ("string", "vector")
        return tok.value in BASE_TYPES

    def parse_type(self) -> tuple[str, bool]:
        is_const = bool(self.accept("const"))
        prefix = ""
        if self.is_("std") and self.is_("::", 1):
            self.next()
            self.next()
            prefix = "std::"
        tok = self.peek()
        if tok.value == "vector":
            self.next()
            self.expect("<")
            inner, inner_const = self.parse_type()
            if inner_const:
                raise LangError("unsupported", tok.line, tok.col, what="const")
            if self.is_(">>"):
                cur = self.peek()
                idx = self.pos
                self.tokens[idx] = Token("op", ">", cur.line, cur.col)
                self.tokens.insert(idx, Token("op", ">", cur.line, cur.col))
            self.expect(">")
            name = f"{prefix}vector<{inner}>"
        elif tok.value in ("string", "auto", "size_t", "bool", "void", "float", "double", "char", "int"):
            self.next()
            name = prefix + tok.value
        elif tok.value in ("short", "long", "signed", "unsigned"):
            words = []
            while self.peek().kind == "ident" and self.peek().value in (
                "short",
                "long",
                "signed",
                "unsigned",
                "int",
                "char",
                "double",
            ):
                words.append(self.next().value)
            name = normalize_int_type(words)
        else:
            raise LangError("expected", tok.line, tok.col, expected="type", found=tok.value or "EOF")
        if prefix and not name.startswith("std::"):
            name = prefix + name
        if self.is_("*"):
            star = self.peek()
            raise LangError("unsupported", star.line, star.col, what="pointers")
        return name, is_const

    # ── program ──
    def parse_program(self) -> dict:
        body: list[dict] = []
        while True:
            raw = self.tokens[self.pos]
            if raw.kind == "eof":
                break
            if raw.kind == "comment":
                self.pos += 1
                body.append(_node("comment", raw.line, text=raw.value))
                continue
            if raw.kind == "pp":
                self.pos += 1
                body.append(self.parse_directive(raw))
                continue
            body.extend(self.parse_top_item())
        return _node("program", body=body)

    def parse_directive(self, tok: Token) -> dict:
        include = re.match(r'^#\s*include\s*(<[^>]*>|"[^"]*")\s*$', tok.value)
        if include:
            return _node("include", tok.line, header=include.group(1))
        define = re.match(r"^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$", tok.value)
        if define:
            try:
                sub = Parser(define.group(2))
                value = sub.parse_expr()
                if sub.peek().kind == "eof":
                    return _node("define", tok.line, name=define.group(1), value=value)
            except LangError:
                pass
        return _node("raw", tok.line, text=tok.value)

    def parse_top_item(self) -> list[dict]:
        tok = self.peek()
        if self.is_("using"):
            self.next()
            self.expect("namespace")
            ns = self.expect_ident("namespace").value
            self.expect(";")
            return [_node("using", tok.line, ns=ns)]
        if not self.starts_type():
            if tok.kind == "ident" and tok.value in ("struct", "class", "typedef", "template"):
                raise LangError("unsupported", tok.line, tok.col, what=tok.value)
            raise LangError("expected", tok.line, tok.col, expected="declaration", found=tok.value or "EOF")
        vtype, is_const = self.parse_type()
        name_tok = self.expect_ident()
        if self.is_("(") and not is_const and (self.is_(")", 1) or self.starts_type(1)):
            return [self.parse_function(vtype, name_tok)]
        return self.parse_declarators(vtype, is_const, name_tok, tok.line)

    def parse_function(self, ret: str, name_tok: Token) -> dict:
        self.expect("(")
        params = []
        if self.is_("void") and self.is_(")", 1):
            self.next()
        while not self.is_(")"):
            ptype, pconst = self.parse_type()
            ref = bool(self.accept("&"))
            pname = self.expect_ident("parameter").value
            array = False
            if self.accept("["):
                if not self.is_("]"):
                    self.parse_expr()
                self.expect("]")
                array = True
            params.append(_node("param", vtype=ptype, name=pname, ref=ref, array=array, const=pconst))
            if not self.accept(","):
                break
        self.expect(")")
        if self.accept(";"):
            return _node("func", name_tok.line, ret=ret, name=name_tok.value, params=params, body=None)
        body = self.parse_block()
        return _node("func", name_tok.line, ret=ret, name=name_tok.value, params=params, body=body)

    def parse_declarators(self, vtype: str, is_const: bool, first: Token, line: int) -> list[dict]:
        decls = []
        name_tok = first
        while True:
            decls.append(self.parse_decl_rest(vtype, is_const, name_tok, line))
            if not self.accept(","):
                break
            name_tok = self.expect_ident()
        self.expect(";")
        return decls

    def parse_decl_rest(self, vtype: str, is_const: bool, name_tok: Token, line: int | None) -> dict:
        decl = {
            "vtype": vtype,
            "name": name_tok.value,
            "const": is_const,
            "array": False,
            "size": None,
            "init": None,
            "list": None,
            "ctor": None,
        }
        if self.accept("["):
            decl["array"] = True
            decl["size"] = None if self.is_("]") else self.parse_expr()
            self.expect("]")
            if self.is_("["):
                t = self.peek()
                raise LangError("unsupported", t.line, t.col, what="2D arrays")
        if self.is_("(") and not decl["array"]:
            self.next()
            decl["ctor"] = self.parse_args(")")
        elif self.accept("="):
            if self.is_("{"):
                self.next()
                decl["list"] = self.parse_args("}")
            else:
                decl["init"] = self.parse_expr()
        elif self.is_("{"):
            self.next()
            decl["list"] = self.parse_args("}")
        return _node("decl", line if line is not None else name_tok.line, **decl)

    def parse_args(self, close: str) -> list[dict]:
        args = []
        while not self.is_(close):
            args.append(self.parse_expr())
            if not self.accept(","):
                break
        self.expect(close)
        return args

    # ── statements ──
    def parse_block(self) -> list[dict]:
        self.expect("{")
        body: list[dict] = []
        while True:
            raw = self.tokens[self.pos]
            if raw.kind == "comment":
                self.pos += 1
                body.append(_node("comment", raw.line, text=raw.value))
                continue
            if raw.kind == "eof":
                raise LangError("expected", raw.line, raw.col, expected="}", found="EOF")
            if self.is_("}"):
                break
            body.extend(self.parse_statement())
        self.expect("}")
        return body

    def parse_body(self) -> list[dict]:
        if self.is_("{"):
            return self.parse_block()
        return self.parse_statement()

    def parse_statement(self) -> list[dict]:
        raw = self.tokens[self.pos]
        if raw.kind == "pp":
            self.pos += 1
            return [_node("raw", raw.line, text=raw.value)]
        tok = self.peek()
        line = tok.line
        if tok.kind == "op" and tok.value == "{":
            return self.parse_block()
        if tok.kind == "op" and tok.value == ";":
            self.next()
            return []
        if tok.kind == "ident":
            v = tok.value
            if v == "if":
                return [self.parse_if()]
            if v == "while":
                self.next()
                self.expect("(")
                cond = self.parse_expr()
                self.expect(")")
                return [_node("while", line, cond=cond, body=self.parse_body())]
            if v == "do":
                self.next()
                body = self.parse_body()
                self.expect("while")
                self.expect("(")
                cond = self.parse_expr()
                self.expect(")")
                self.expect(";")
                return [_node("dowhile", line, body=body, cond=cond)]
            if v == "for":
                return [self.parse_for()]
            if v == "return":
                self.next()
                value = None if self.is_(";") else self.parse_expr()
                self.expect(";")
                return [_node("return", line, value=value)]
            if v in ("break", "continue"):
                self.next()
                self.expect(";")
                return [_node(v, line)]
            if v == "else":
                raise LangError("else_without_if", tok.line, tok.col)
            if v in ("switch", "goto", "struct", "typedef", "class"):
                raise LangError("unsupported", tok.line, tok.col, what=v)
            if v == "using":
                return self.parse_top_item()
            if self.starts_type():
                vtype, is_const = self.parse_type()
                name_tok = self.expect_ident()
                return self.parse_declarators(vtype, is_const, name_tok, line)
            special = self.parse_console(line)
            if special:
                return [special]
        stmt = self.simple_statement(line)
        self.expect(";")
        return [stmt]

    def parse_console(self, line: int) -> dict | None:
        std = self.is_("std") and self.is_("::", 1)
        at = 2 if std else 0
        name = self.peek(at).value
        if not std and name in ("printf", "scanf") and self.is_("(", 1) and self.peek(2).kind == "str":
            self.next()
            self.next()
            fmt = self.next().value
            while self.peek().kind == "str":
                fmt += self.next().value
            args = []
            while self.accept(","):
                args.append(self.parse_expr())
            self.expect(")")
            self.expect(";")
            return _node(name, line, format=fmt, args=args)
        if (name == "cout" and self.is_("<<", at + 1)) or (name == "cin" and self.is_(">>", at + 1)):
            if std:
                self.next()
                self.next()
            self.next()
            op = "<<" if name == "cout" else ">>"
            items = []
            while self.accept(op):
                items.append(self.parse_binary(ADDITIVE_LEVEL))
            self.expect(";")
            if name == "cout":
                return _node("cout", line, items=items, std=std)
            return _node("cin", line, targets=items, std=std)
        return None

    def simple_statement(self, line: int) -> dict:
        expr = self.parse_expr()
        if expr["type"] == "bin" and expr["op"] in ASSIGN_OPS:
            return _node("assign", line, target=expr["left"], op=expr["op"], value=expr["right"])
        if expr["type"] == "incdec":
            return _node("incr", line, target=expr["target"], op=expr["op"], prefix=expr["prefix"])
        return _node("exprstmt", line, expr=expr)

    def parse_if(self) -> dict:
        line = self.next().line
        self.expect("(")
        cond = self.parse_expr()
        self.expect(")")
        branches = [_node("branch", cond=cond, body=self.parse_body())]
        orelse = None
        while self.is_("else"):
            self.next()
            if self.is_("if"):
                self.next()
                self.expect("(")
                c = self.parse_expr()
                self.expect(")")
                branches.append(_node("branch", cond=c, body=self.parse_body()))
            else:
                orelse = self.parse_body()
                break
        return _node("if", line, branches=branches, orelse=orelse)

    def parse_for(self) -> dict:
        line = self.next().line
        self.expect("(")
        if self.starts_type():
            save = self.pos
            vtype, _ = self.parse_type()
            ref = bool(self.accept("&"))
            name_tok = self.expect_ident()
            if self.accept(":"):
                it = self.parse_expr()
                self.expect(")")
                return _node(
                    "foreach", line, vtype=vtype, ref=ref, name=name_tok.value, iter=it, body=self.parse_body()
                )
            self.pos = save
        init = None
        if not self.is_(";"):
            if self.starts_type():
                vtype, is_const = self.parse_type()
                name_tok = self.expect_ident()
                init = self.parse_decl_rest(vtype, is_const, name_tok, line)
                if self.is_(","):
                    t = self.peek()
                    raise LangError("unsupported", t.line, t.col, what="for_multi")
            else:
                init = self.simple_statement(line)
        self.expect(";")
        cond = None if self.is_(";") else self.parse_expr()
        self.expect(";")
        update = None if self.is_(")") else self.simple_statement(line)
        if self.is_(","):
            t = self.peek()
            raise LangError("unsupported", t.line, t.col, what="for_multi")
        self.expect(")")
        return _node("for", line, init=init, cond=cond, update=update, body=self.parse_body())

    # ── expressions ──
    def parse_expr(self) -> dict:
        left = self.parse_ternary()
        tok = self.peek()
        if tok.kind == "op" and tok.value in ASSIGN_OPS:
            self.next()
            right = self.parse_expr()
            return _node("bin", op=tok.value, left=left, right=right)
        return left

    def parse_ternary(self) -> dict:
        cond = self.parse_binary(0)
        if self.accept("?"):
            then = self.parse_expr()
            self.expect(":")
            otherwise = self.parse_ternary()
            return _node("ternary", cond=cond, then=then, **{"else": otherwise})
        return cond

    def parse_binary(self, level: int) -> dict:
        if level >= len(BINARY_LEVELS):
            return self.parse_unary()
        left = self.parse_binary(level + 1)
        while True:
            tok = self.peek()
            if tok.kind == "op" and tok.value in BINARY_LEVELS[level]:
                self.next()
                right = self.parse_binary(level + 1)
                left = _node("bin", op=tok.value, left=left, right=right)
            else:
                return left

    def parse_unary(self) -> dict:
        tok = self.peek()
        if tok.kind == "op":
            if tok.value in ("-", "+", "!", "~", "&"):
                self.next()
                expr = self.parse_unary()
                if tok.value == "-" and expr["type"] == "num" and not expr["value"].startswith("-"):
                    return {**expr, "value": "-" + expr["value"]}
                return _node("un", op=tok.value, expr=expr)
            if tok.value in ("++", "--"):
                self.next()
                return _node("incdec", op=tok.value, prefix=True, target=self.parse_unary())
            if tok.value == "*":
                raise LangError("unsupported", tok.line, tok.col, what="pointers")
            if tok.value == "(" and self.starts_type(1) and not self.is_("std", 1):
                self.next()
                vtype, _ = self.parse_type()
                self.expect(")")
                return _node("cast", vtype=vtype, expr=self.parse_unary())
        return self.parse_postfix(self.parse_primary())

    def parse_postfix(self, expr: dict) -> dict:
        while True:
            tok = self.peek()
            if tok.kind != "op":
                return expr
            if tok.value == "(" and expr["type"] == "var":
                self.next()
                expr = _node("call", expr.get("line"), name=expr["name"], args=self.parse_args(")"))
            elif tok.value == "[":
                self.next()
                index = self.parse_expr()
                self.expect("]")
                expr = _node("index", obj=expr, index=index)
            elif tok.value == ".":
                self.next()
                name = self.expect_ident("member").value
                if not self.is_("("):
                    t = self.peek()
                    raise LangError("unsupported", t.line, t.col, what="members")
                self.next()
                expr = _node("mcall", obj=expr, name=name, args=self.parse_args(")"))
            elif tok.value in ("++", "--"):
                self.next()
                expr = _node("incdec", op=tok.value, prefix=False, target=expr)
            elif tok.value == "->":
                raise LangError("unsupported", tok.line, tok.col, what="pointers")
            else:
                return expr

    def parse_primary(self) -> dict:
        tok = self.next()
        if tok.kind == "num":
            return _node("num", value=tok.value)
        if tok.kind == "str":
            value = tok.value
            while self.peek().kind == "str":
                value += self.next().value
            return _node("str", value=value)
        if tok.kind == "char":
            return _node("char", value=tok.value)
        if tok.kind == "ident":
            if tok.value in ("true", "false"):
                return _node("bool", value=tok.value == "true")
            if tok.value == "__":
                return _node("slot")
            if tok.value in STATEMENT_KEYWORDS or (tok.value in BASE_TYPES and tok.value != "string"):
                raise LangError("expected", tok.line, tok.col, expected="value", found=tok.value)
            name = tok.value
            if name == "std" and self.is_("::"):
                self.next()
                name = "std::" + self.expect_ident().value
            return _node("var", name=name, line=tok.line)
        if tok.kind == "op" and tok.value == "(":
            expr = self.parse_expr()
            self.expect(")")
            return expr
        raise LangError("expected", tok.line, tok.col, expected="value", found=tok.value or "EOF")


def parse_program(source: str) -> dict:
    return Parser(source).parse_program()
