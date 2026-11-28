"""Static checks ("compilation"): the errors and warnings a C / C++ compiler would give,
phrased as codes the UI and MichiCode translate. Errors block execution, warnings do not.
"""

from __future__ import annotations

from backend.engine.cio import format_specs, scanf_specs
from backend.engine.interpreter import usual_type
from backend.engine.library import FUNCTIONS, NAMES, STRING_METHODS, TYPES, VECTOR_METHODS
from backend.engine.values import base_type, is_float, is_int, is_string, is_vector, parse_number, vector_elem

MATH_DOUBLE = {
    "sqrt",
    "pow",
    "fabs",
    "floor",
    "ceil",
    "round",
    "trunc",
    "sin",
    "cos",
    "tan",
    "atan",
    "atan2",
    "log",
    "log10",
    "log2",
    "exp",
    "fmod",
    "hypot",
    "cbrt",
    "atof",
    "stod",
}
LOOPS = ("while", "dowhile", "for", "foreach")


class Scope:
    def __init__(self, parent: Scope | None = None):
        self.vars: dict[str, dict] = {}
        self.parent = parent

    def lookup(self, name: str) -> dict | None:
        s = self
        while s is not None:
            if name in s.vars:
                return s.vars[name]
            s = s.parent
        return None


class Checker:
    def __init__(self, program: dict, lang: str):
        self.program = program
        self.lang = lang
        self.cpp = lang == "cpp"
        self.diagnostics: list[dict] = []
        self.headers: set[str] = set()
        self.using_std = False
        self.funcs: dict[str, dict] = {}
        self.defines: dict[str, dict] = {}
        self.current_fn: dict | None = None
        self.loop_depth = 0
        self.line = 0
        self.has_return = False
        self._reported: set[tuple] = set()

    # ── diagnostics ──
    def error(self, code: str, line: int | None = None, **params) -> None:
        self._add("error", code, line, params)

    def warn(self, code: str, line: int | None = None, **params) -> None:
        self._add("warning", code, line, params)

    def _add(self, severity: str, code: str, line: int | None, params: dict) -> None:
        line = self.line if line is None else line
        key = (severity, code, line, tuple(sorted((k, str(v)) for k, v in params.items())))
        if key in self._reported:
            return
        self._reported.add(key)
        self.diagnostics.append({"severity": severity, "code": code, "line": line, "params": params})

    # ── helpers ──
    def has_header(self, headers) -> bool:
        accepted = set(headers)
        if self.cpp and ("<stdio.h>" in accepted or "<cstdio>" in accepted):
            accepted.add("<iostream>")
        return bool(self.headers & accepted)

    def needs(self, name: str, spec: dict, explicit_std: bool, line: int) -> None:
        if spec.get("cpp_only") and not self.cpp:
            self.error("cpp_only", line, name=name)
            return
        if not self.has_header(spec["headers"]):
            header = (
                spec["headers"][1]
                if self.cpp and len(spec["headers"]) > 1 and spec["headers"][1].startswith("<c")
                else spec["headers"][0]
            )
            self.error("missing_header", line, name=name, header=header)
        if self.cpp and spec.get("std") and not explicit_std and not self.using_std:
            self.error("needs_std", line, name=name)

    def check_type(self, vtype: str, line: int) -> None:
        explicit = vtype.startswith("std::")
        b = base_type(vtype)
        if b.startswith("vector<"):
            self.needs("vector", TYPES["vector"], explicit, line)
            self.check_type(vector_elem(vtype), line)
        elif b == "string":
            self.needs("string", TYPES["string"], explicit, line)
        elif b == "bool" and not self.cpp and "<stdbool.h>" not in self.headers:
            self.error("missing_header", line, name="bool", header="<stdbool.h>")
        elif b == "auto" and not self.cpp:
            self.error("cpp_only", line, name="auto")

    # ── program ──
    def run(self) -> list[dict]:
        top = Scope()
        self.globals = top
        for item in self.program["body"]:
            self.line = item.get("line", self.line)
            t = item["type"]
            if t == "include":
                self.headers.add(item["header"].replace(" ", ""))
            elif t == "define":
                self.defines[item["name"]] = item["value"]
                self.expr(item["value"], top)
            elif t == "using":
                if not self.cpp:
                    self.error("cpp_only", item.get("line"), name="using namespace")
                elif item["ns"] == "std":
                    self.using_std = True
            elif t == "func":
                self.function(item, top)
            elif t == "decl":
                self.decl(item, top)
            elif t == "raw":
                self.error("unsupported_line", item.get("line"), text=item.get("text", ""))
            elif t == "comment":
                pass
            else:
                self.error("not_top_level", item.get("line"), what=t)
        main = self.funcs.get("main")
        if not main or main.get("body") is None:
            self.error("no_main", 1)
        elif base_type(main["ret"]) != "int":
            self.error("main_int", main.get("line"))
        return self.diagnostics

    def function(self, fn: dict, scope: Scope) -> None:
        name = fn["name"]
        line = fn.get("line")
        self.check_type(fn["ret"], line)
        previous = self.funcs.get(name)
        if previous is not None and previous.get("body") is not None and fn.get("body") is not None:
            self.error("redefined_function", line, name=name)
        if previous is not None and len(previous["params"]) != len(fn["params"]):
            self.error("prototype_mismatch", line, name=name)
        if fn.get("body") is None:
            if previous is None:
                self.funcs[name] = fn
            return
        self.funcs[name] = fn
        local = Scope(scope)
        for p in fn["params"]:
            self.check_type(p["vtype"], line)
            if p.get("ref") and not self.cpp:
                self.error("cpp_only", line, name="&")
            if base_type(p["vtype"]) == "void":
                self.error("void_variable", line, name=p["name"])
            if p["name"] in local.vars:
                self.error("redeclared", line, name=p["name"])
            local.vars[p["name"]] = {
                "vtype": p["vtype"] + ("[]" if p.get("array") else ""),
                "const": p.get("const", False),
            }
        self.current_fn = fn
        self.has_return = False
        self.block(fn["body"], local, new_scope=False)
        if base_type(fn["ret"]) != "void" and name != "main" and not self.has_return:
            self.warn("missing_return", line, name=name)
        self.current_fn = None

    def decl(self, node: dict, scope: Scope) -> None:
        line = node.get("line", self.line)
        self.line = line
        vtype = node["vtype"]
        name = node["name"]
        self.check_type(vtype, line)
        if base_type(vtype) == "void":
            self.error("void_variable", line, name=name)
        if name in scope.vars:
            self.error("redeclared", line, name=name)
        if name in FUNCTIONS or name in self.funcs:
            self.warn("shadows_function", line, name=name)
        for part in ("size", "init"):
            if node.get(part) is not None:
                self.expr(node[part], scope)
        for part in ("list", "ctor"):
            for e in node.get(part) or []:
                self.expr(e, scope)
        if node.get("array"):
            if node.get("size") is None and node.get("list") is None and node.get("init") is None:
                self.error("array_size_missing", line, name=name)
            if node.get("size") is not None:
                st = self.type_of(node["size"], scope)
                if st and not is_int(st):
                    self.error("array_size_int", line, name=name)
            if node.get("init") is not None and not (node["init"]["type"] == "str" and base_type(vtype) == "char"):
                self.error("array_init", line, name=name)
            scope.vars[name] = {"vtype": vtype + "[]", "const": node.get("const", False)}
            return
        if base_type(vtype) == "auto" and node.get("init") is None:
            self.error("auto_needs_init", line, name=name)
        if node.get("const") and node.get("init") is None and node.get("ctor") is None and not is_string(vtype):
            self.error("const_needs_init", line, name=name)
        if node.get("init") is not None:
            self.check_assign_types(vtype, node["init"], scope, line, name)
            self.check_int_division(vtype, node["init"], scope, line)
        if node.get("list") is not None and not is_vector(vtype):
            self.error("list_needs_array", line, name=name)
        scope.vars[name] = {
            "vtype": vtype if base_type(vtype) != "auto" else (self.type_of(node["init"], scope) or "int"),
            "const": node.get("const", False),
        }

    def check_assign_types(self, target: str, value: dict, scope: Scope, line: int, name: str) -> None:
        vt = self.type_of(value, scope)
        b = base_type(target)
        if vt is None:
            return
        if (is_int(b) or is_float(b)) and vt in ("cstr", "string"):
            self.error("type_mismatch", line, name=name, expected=target, got="text")
        elif b == "string" and (is_int(vt) or is_float(vt)) and vt != "char":
            self.error("type_mismatch", line, name=name, expected=target, got=vt)
        elif b.startswith("vector<") and not is_vector(vt):
            self.error("type_mismatch", line, name=name, expected=target, got=vt)

    def check_int_division(self, target: str, value: dict, scope: Scope, line: int) -> None:
        if not is_float(base_type(target)):
            return
        if value["type"] == "bin" and value["op"] == "/":
            lt, rt = self.type_of(value["left"], scope), self.type_of(value["right"], scope)
            if lt and rt and is_int(lt) and is_int(rt):
                self.warn("int_division", line)

    # ── statements ──
    def block(self, stmts: list | None, scope: Scope, new_scope: bool = True) -> None:
        inner = Scope(scope) if new_scope else scope
        for s in stmts or []:
            self.stmt(s, inner)

    def stmt(self, node: dict, scope: Scope) -> None:
        if "line" in node:
            self.line = node["line"]
        line = self.line
        t = node["type"]
        if t == "decl":
            self.decl(node, scope)
        elif t == "assign":
            self.assign_target(node["target"], scope, line)
            self.expr(node["target"], scope)
            self.expr(node["value"], scope)
            tt = self.type_of(node["target"], scope)
            if tt and node["op"] == "=":
                self.check_assign_types(tt, node["value"], scope, line, node["target"].get("name", ""))
                self.check_int_division(tt, node["value"], scope, line)
            if node["op"] == "%=":
                vt = self.type_of(node["value"], scope)
                if (tt and is_float(base_type(tt))) or (vt and is_float(vt)):
                    self.error("mod_float", line)
        elif t == "incr":
            self.assign_target(node["target"], scope, line)
            self.expr(node["target"], scope)
        elif t == "exprstmt":
            self.expr(node["expr"], scope)
        elif t == "printf":
            self.check_printf(node["format"], node["args"], scope, line)
        elif t == "scanf":
            self.check_scanf(node["format"], node["args"], scope, line)
        elif t == "cout":
            self.needs("cout", NAMES["cout"], node.get("std", False), line)
            for item in node["items"]:
                self.expr(item, scope)
                it = self.type_of(item, scope)
                if it == "void":
                    self.error("void_value", line)
        elif t == "cin":
            self.needs("cin", NAMES["cin"], node.get("std", False), line)
            for target in node["targets"]:
                self.assign_target(target, scope, line)
                self.expr(target, scope)
        elif t == "if":
            for branch in node["branches"]:
                self.condition(branch["cond"], scope, line)
                self.block(branch["body"], scope)
            if node.get("orelse") is not None:
                self.block(node["orelse"], scope)
        elif t in ("while", "dowhile"):
            self.condition(node["cond"], scope, line)
            self.loop_depth += 1
            self.block(node["body"], scope)
            self.loop_depth -= 1
        elif t == "for":
            inner = Scope(scope)
            if node.get("init") is not None:
                self.stmt(node["init"], inner)
            if node.get("cond") is not None:
                self.condition(node["cond"], inner, line)
            if node.get("update") is not None:
                self.stmt(node["update"], inner)
            self.loop_depth += 1
            self.block(node["body"], inner)
            self.loop_depth -= 1
        elif t == "foreach":
            if not self.cpp:
                self.error("cpp_only", line, name="for (x : v)")
            self.expr(node["iter"], scope)
            inner = Scope(scope)
            it = self.type_of(node["iter"], scope)
            if it and not (it.endswith("[]") or is_vector(it) or is_string(it)):
                self.error("not_iterable", line)
            elem = node["vtype"]
            if base_type(elem) == "auto" and it:
                elem = vector_elem(it) if is_vector(it) else ("char" if is_string(it) else it[:-2])
            inner.vars[node["name"]] = {"vtype": elem, "const": False}
            self.loop_depth += 1
            self.block(node["body"], inner, new_scope=False)
            self.loop_depth -= 1
        elif t == "return":
            self.has_return = True
            fn = self.current_fn
            if node.get("value") is not None:
                self.expr(node["value"], scope)
                if fn and base_type(fn["ret"]) == "void":
                    self.error("void_return_value", line, name=fn["name"])
                elif fn:
                    self.check_assign_types(fn["ret"], node["value"], scope, line, fn["name"])
            elif fn and base_type(fn["ret"]) != "void":
                self.error("missing_return_value", line, name=fn["name"])
        elif t in ("break", "continue"):
            if self.loop_depth == 0:
                self.error("break_outside_loop", line, keyword=t)
        elif t == "comment":
            pass
        elif t == "raw":
            self.error("unsupported_line", line, text=node.get("text", ""))
        elif t in ("include", "define", "using", "func"):
            self.error("not_in_function", line, what=t)
        else:
            self.error("unsupported", line, what=t)

    def condition(self, cond: dict | None, scope: Scope, line: int) -> None:
        if cond is None:
            return
        if cond["type"] == "bin" and cond["op"] == "=":
            self.warn("assign_in_condition", line)
        self.expr(cond, scope)
        ct = self.type_of(cond, scope)
        if ct and (is_string(ct) or is_vector(ct)):
            self.error("bad_condition", line)

    def assign_target(self, target: dict, scope: Scope, line: int) -> None:
        if target["type"] == "var":
            name = target["name"]
            info = scope.lookup(name)
            if info is None:
                if name in self.defines:
                    self.error("assign_define", line, name=name)
                return
            if info.get("const"):
                self.error("assign_const", line, name=name)
            elif info["vtype"].endswith("[]"):
                self.error("assign_array", line, name=name)
        elif target["type"] == "index":
            base = target["obj"]
            if base["type"] == "var":
                info = scope.lookup(base["name"])
                if info and info.get("const"):
                    self.error("assign_const", line, name=base["name"])
        elif target["type"] != "slot":
            self.error("not_lvalue", line)

    # ── console formats ──
    def check_printf(self, fmt: str, args: list, scope: Scope, line: int) -> None:
        self.needs("printf", FUNCTIONS["printf"], False, line)
        for a in args:
            self.expr(a, scope)
        specs = format_specs(fmt)
        if len(specs) != len(args):
            self.error("format_count", line, name="printf", expected=len(specs), got=len(args))
            return
        for (conv, _length), arg in zip(specs, args, strict=True):
            at = self.type_of(arg, scope)
            if at is None or conv == "*":
                continue
            if conv in "diouxX" and (is_float(at) or at in ("cstr", "string") or at.endswith("[]")):
                self.error("format_type", line, spec="%" + conv, got=self.type_label(at))
            elif conv in "fFeEgG" and not is_float(at):
                self.error("format_type", line, spec="%" + conv, got=self.type_label(at))
            elif conv == "c" and not is_int(at):
                self.error("format_type", line, spec="%c", got=self.type_label(at))
            elif conv == "s" and at not in ("cstr", "char[]"):
                code = "format_cpp_string" if is_string(at) else "format_type"
                self.error(code, line, spec="%s", got=self.type_label(at))

    def check_scanf(self, fmt: str, args: list, scope: Scope, line: int) -> None:
        self.needs("scanf", FUNCTIONS["scanf"], False, line)
        specs = scanf_specs(fmt)
        if len(specs) != len(args):
            self.error("format_count", line, name="scanf", expected=len(specs), got=len(args))
        for spec, arg in zip(specs, args, strict=False):
            if arg["type"] == "un" and arg["op"] == "&":
                inner = arg["expr"]
                self.expr(inner, scope)
                self.assign_target(inner, scope, line)
                tt = self.type_of(inner, scope)
                if tt is None:
                    continue
                if spec == "s" or spec.startswith("["):
                    if tt.endswith("[]"):
                        self.warn("scanf_amp_array", line, name=inner.get("name", ""))
                    else:
                        self.error("scanf_type", line, spec="%s", got=self.type_label(tt))
                    continue
                base = base_type(tt)
                conv = spec.rstrip("l")
                long_ = spec.endswith("l") and len(spec) > 1
                if conv in "diouxX" and not is_int(base):
                    self.error("scanf_type", line, spec="%" + spec, got=self.type_label(tt))
                elif conv in "diouxX" and base == "char":
                    self.error("scanf_type", line, spec="%" + spec, got="char")
                elif conv in "fFeEgG":
                    if base == "double" and not long_:
                        self.error("scanf_double", line, name=inner.get("name", ""))
                    elif base == "float" and long_:
                        self.error("scanf_type", line, spec="%" + spec, got="float")
                    elif not is_float(base):
                        self.error("scanf_type", line, spec="%" + spec, got=self.type_label(tt))
                elif conv == "c" and base != "char":
                    self.error("scanf_type", line, spec="%c", got=self.type_label(tt))
                elif conv == "s":
                    self.error("scanf_type", line, spec="%s", got=self.type_label(tt))
            else:
                self.expr(arg, scope)
                tt = self.type_of(arg, scope)
                if tt and tt.endswith("[]") and base_type(tt[:-2]) == "char":
                    continue
                if tt and is_string(tt):
                    self.error("scanf_cpp_string", line, name=arg.get("name", ""))
                else:
                    self.error("scanf_needs_amp", line, name=arg.get("name", "?"))

    @staticmethod
    def type_label(t: str) -> str:
        return {"cstr": "char*"}.get(t, t)

    # ── expressions ──
    def expr(self, node: dict | None, scope: Scope) -> None:
        if node is None:
            return
        t = node["type"]
        if t == "slot":
            self.error("empty_slot", self.line)
        elif t == "var":
            self.name_ref(node["name"], scope, node.get("line"))
        elif t == "bin":
            self.expr(node["left"], scope)
            self.expr(node["right"], scope)
            op = node["op"]
            if op in ("=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>="):
                self.assign_target(node["left"], scope, self.line)
            if op == "%":
                lt, rt = self.type_of(node["left"], scope), self.type_of(node["right"], scope)
                if (lt and is_float(lt)) or (rt and is_float(rt)):
                    self.error("mod_float", self.line)
            if op in ("==", "!="):
                lt, rt = self.type_of(node["left"], scope), self.type_of(node["right"], scope)
                if lt in ("cstr", "char[]") and rt in ("cstr", "char[]"):
                    self.error("compare_cstrings", self.line)
            if op == "/" and node["right"]["type"] == "num":
                try:
                    if parse_number(node["right"]["value"])[0] == 0:
                        self.warn("div_zero_literal", self.line)
                except ValueError:
                    pass
        elif t == "un":
            self.expr(node["expr"], scope)
            if node["op"] == "&" and node["expr"]["type"] not in ("var", "index"):
                self.error("not_lvalue", self.line)
        elif t == "incdec":
            self.assign_target(node["target"], scope, self.line)
            self.expr(node["target"], scope)
        elif t == "cast":
            self.check_type(node["vtype"], self.line)
            self.expr(node["expr"], scope)
        elif t == "call":
            self.call(node, scope)
        elif t == "mcall":
            self.expr(node["obj"], scope)
            for a in node["args"]:
                self.expr(a, scope)
            ot = self.type_of(node["obj"], scope)
            if ot is None:
                return
            if not self.cpp:
                self.error("cpp_only", self.line, name="." + node["name"] + "()")
            elif is_string(ot):
                self.method_arity(STRING_METHODS, node, "string")
            elif is_vector(ot):
                self.method_arity(VECTOR_METHODS, node, "vector")
            else:
                self.error("no_methods", self.line, name=node["name"], got=self.type_label(ot))
        elif t == "index":
            self.expr(node["obj"], scope)
            self.expr(node["index"], scope)
            ot = self.type_of(node["obj"], scope)
            if ot and not (ot.endswith("[]") or is_vector(ot) or is_string(ot) or ot == "cstr"):
                self.error("not_array", self.line, name=node["obj"].get("name", ""))
            it = self.type_of(node["index"], scope)
            if it and not is_int(it):
                self.error("index_int", self.line)
        elif t == "ternary":
            self.expr(node["cond"], scope)
            self.expr(node["then"], scope)
            self.expr(node["else"], scope)

    def method_arity(self, table: dict, node: dict, kind: str) -> None:
        spec = table.get(node["name"])
        if spec is None:
            self.error("unknown_method", self.line, name=node["name"], kind=kind)
        elif not spec[0] <= len(node["args"]) <= spec[1]:
            self.error("arg_count", self.line, name=node["name"], expected=spec[0], got=len(node["args"]))

    def name_ref(self, name: str, scope: Scope, line: int | None) -> None:
        explicit = name.startswith("std::")
        plain = name[5:] if explicit else name
        if scope.lookup(name) is not None or scope.lookup(plain) is not None:
            return
        if plain in self.defines:
            return
        if plain in NAMES:
            self.needs(plain, NAMES[plain], explicit, line or self.line)
            return
        if plain in self.funcs or plain in FUNCTIONS:
            self.error("function_as_value", line, name=plain)
            return
        self.error("undeclared", line, name=name)

    def call(self, node: dict, scope: Scope) -> None:
        name = node["name"]
        line = node.get("line") or self.line
        explicit = name.startswith("std::")
        plain = name[5:] if explicit else name
        for a in node["args"]:
            if not (plain == "scanf" and a["type"] == "un"):
                self.expr(a, scope)
        if scope.lookup(plain) is not None and plain not in self.funcs:
            self.error("not_a_function", line, name=plain)
            return
        fn = self.funcs.get(plain)
        if fn is not None and not explicit:
            if len(fn["params"]) != len(node["args"]):
                self.error("arg_count", line, name=plain, expected=len(fn["params"]), got=len(node["args"]))
            for p, a in zip(fn["params"], node["args"], strict=False):
                if p.get("ref") and a["type"] not in ("var", "index"):
                    self.error("ref_needs_variable", line, name=p["name"])
                if p.get("array"):
                    at = self.type_of(a, scope)
                    if at and not (at.endswith("[]") or is_vector(at)):
                        self.error("expected_array", line, name=p["name"])
            return
        spec = FUNCTIONS.get(plain)
        if spec is None:
            if self.current_fn and plain == self.current_fn["name"]:
                return
            self.error("undeclared_function", line, name=name)
            return
        self.needs(plain, spec, explicit, line)
        if not spec["min"] <= len(node["args"]) <= spec["max"]:
            self.error("arg_count", line, name=plain, expected=spec["min"], got=len(node["args"]))
            return
        if plain == "printf" and node["args"] and node["args"][0]["type"] == "str":
            self.check_printf(node["args"][0]["value"], node["args"][1:], scope, line)
        elif plain == "scanf" and node["args"] and node["args"][0]["type"] == "str":
            self.check_scanf(node["args"][0]["value"], node["args"][1:], scope, line)
        for i in spec["refs"]:
            if i < len(node["args"]) and node["args"][i]["type"] not in ("var", "index"):
                self.error("ref_needs_variable", line, name=plain)

    # ── types ──
    def type_of(self, node: dict | None, scope: Scope) -> str | None:
        if node is None:
            return None
        t = node["type"]
        try:
            if t == "num":
                return parse_number(node["value"])[1]
            if t == "str":
                return "cstr"
            if t == "char":
                return "char"
            if t == "bool":
                return "bool"
            if t == "var":
                name = node["name"]
                plain = name[5:] if name.startswith("std::") else name
                info = scope.lookup(name) or scope.lookup(plain)
                if info:
                    vt = info["vtype"]
                    return vt if vt.endswith("[]") else base_type(vt)
                if plain in self.defines:
                    return self.type_of(self.defines[plain], scope)
                if plain in NAMES and "value" in NAMES[plain]:
                    return NAMES[plain]["value"][1]
                return None
            if t == "bin":
                op = node["op"]
                if op in ("==", "!=", "<", ">", "<=", ">=", "&&", "||"):
                    return "bool" if self.cpp else "int"
                lt, rt = self.type_of(node["left"], scope), self.type_of(node["right"], scope)
                if op in ("=", "+=", "-=", "*=", "/=", "%="):
                    return lt
                if lt is None or rt is None:
                    return None
                if is_string(lt) or is_string(rt):
                    return "string"
                if lt.endswith("[]") or lt == "cstr":
                    return None
                if is_int(lt) or is_float(lt):
                    if is_int(rt) or is_float(rt):
                        return usual_type(lt, rt)
                return None
            if t == "un":
                if node["op"] == "!":
                    return "bool" if self.cpp else "int"
                if node["op"] == "&":
                    return None
                inner = self.type_of(node["expr"], scope)
                return usual_type(inner, "int") if inner and (is_int(inner) or is_float(inner)) else inner
            if t == "incdec":
                return self.type_of(node["target"], scope)
            if t == "cast":
                return base_type(node["vtype"])
            if t == "call":
                plain = node["name"][5:] if node["name"].startswith("std::") else node["name"]
                if plain in self.funcs:
                    return base_type(self.funcs[plain]["ret"])
                if plain in MATH_DOUBLE:
                    return "double"
                if plain in ("strlen",):
                    return "size_t"
                if plain in ("to_string",):
                    return "string"
                if plain in ("max", "min") and len(node["args"]) == 2:
                    a, b = self.type_of(node["args"][0], scope), self.type_of(node["args"][1], scope)
                    return (
                        usual_type(a, b)
                        if a and b and (is_int(a) or is_float(a)) and (is_int(b) or is_float(b))
                        else None
                    )
                if plain == "abs" and node["args"]:
                    a = self.type_of(node["args"][0], scope)
                    return a if a and is_float(a) and self.cpp else "int"
                if plain in ("sort", "reverse", "swap", "srand", "exit"):
                    return "void"
                if plain in ("getline", "setprecision"):
                    return None
                return "int"
            if t == "mcall":
                ot = self.type_of(node["obj"], scope)
                name = node["name"]
                if ot is None:
                    return None
                if is_string(ot):
                    return {
                        "length": "size_t",
                        "size": "size_t",
                        "empty": "bool",
                        "substr": "string",
                        "at": "char",
                        "find": "size_t",
                        "c_str": "cstr",
                        "back": "char",
                        "front": "char",
                        "append": "string",
                    }.get(name, "void" if name in ("push_back", "pop_back", "clear") else None)
                if is_vector(ot):
                    elem = base_type(vector_elem(ot))
                    return {"size": "size_t", "empty": "bool", "back": elem, "front": elem, "at": elem}.get(
                        name, "void" if name in ("push_back", "pop_back", "clear", "resize") else None
                    )
                return None
            if t == "index":
                ot = self.type_of(node["obj"], scope)
                if ot is None:
                    return None
                if ot.endswith("[]"):
                    return base_type(ot[:-2])
                if is_vector(ot):
                    return base_type(vector_elem(ot))
                if is_string(ot) or ot == "cstr":
                    return "char"
                return None
            if t == "ternary":
                return self.type_of(node["then"], scope)
        except (ValueError, KeyError):
            return None
        return None


def check(program: dict, lang: str) -> list[dict]:
    return Checker(program, lang).run()
