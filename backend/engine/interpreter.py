"""Tree-walking interpreter for the supported C / C++ subset.

Safety: every statement and loop iteration costs one step; programs stop with `step_limit`
(probably an infinite loop), `output_limit` or `stack_overflow` instead of hanging the server.
"""

from __future__ import annotations

import math

from backend.engine.cio import InputStream, c_printf, c_scanf, cout_number
from backend.engine.library import NAMES
from backend.engine.values import (
    CArray,
    CppStr,
    Iter,
    LValue,
    RuntimeFault,
    Var,
    Vector,
    base_type,
    convert,
    is_float,
    is_int,
    is_string,
    is_vector,
    parse_number,
    to_float32,
    unescape,
    vector_elem,
    wrap_int,
)

ENDL = object()
FIXED = object()
STREAM_OUT = object()
STREAM_IN = object()
NPOS = (1 << 64) - 1


class BreakSig(Exception):
    pass


class ContinueSig(Exception):
    pass


class ReturnSig(Exception):
    def __init__(self, value):
        self.value = value


class ExitSig(Exception):
    def __init__(self, code: int):
        self.code = code


class RefVar:
    """A reference parameter (int &x): reads and writes go to the caller's variable."""

    __slots__ = ("lv", "vtype", "const", "name")

    def __init__(self, lv: LValue, name: str):
        self.lv = lv
        self.vtype = lv.vtype
        self.const = lv.const
        self.name = name

    @property
    def value(self):
        return self.lv.get()

    @value.setter
    def value(self, v):
        self.lv.set(v)


class Env:
    __slots__ = ("vars", "parent")

    def __init__(self, parent: Env | None = None):
        self.vars: dict = {}
        self.parent = parent

    def lookup(self, name: str):
        env = self
        while env is not None:
            if name in env.vars:
                return env.vars[name]
            env = env.parent
        return None


def usual_type(ta: str, tb: str) -> str:
    ta, tb = base_type(ta), base_type(tb)
    for f in ("long double", "double", "float"):
        if ta == f or tb == f:
            return f

    def promote(t: str) -> str:
        if t in ("bool", "char", "signed char", "unsigned char", "short", "unsigned short"):
            return "int"
        if t == "size_t":
            return "unsigned long"
        return t if is_int(t) else "int"

    pa, pb = promote(ta), promote(tb)
    order = ["int", "unsigned int", "long", "unsigned long", "long long", "unsigned long long"]
    return pa if order.index(pa) >= order.index(pb) else pb


def default_value(t: str):
    if is_float(base_type(t)):
        return 0.0
    if is_string(t):
        return CppStr("")
    if is_vector(t):
        return Vector(vector_elem(t), [])
    return 0


class Interpreter:
    def __init__(
        self, program: dict, lang: str = "c", stdin: str = "", max_steps: int = 300_000, max_output: int = 20_000
    ):
        self.program = program
        self.lang = lang
        self.input = InputStream(stdin)
        self.out: list[str] = []
        self.out_len = 0
        self.steps = 0
        self.max_steps = max_steps
        self.max_output = max_output
        self.funcs: dict[str, dict] = {}
        self.defines: dict[str, dict] = {}
        self.genv = Env()
        self.depth = 0
        self.line = 0
        self.rand_state = 1
        self.precision = 6
        self.fixed = False
        self.cin_failed = False

    # ── entry ──
    def run(self) -> int:
        for item in self.program["body"]:
            t = item["type"]
            if t == "define":
                self.defines[item["name"]] = item["value"]
            elif t == "func":
                if item["body"] is not None or item["name"] not in self.funcs:
                    self.funcs[item["name"]] = item
            elif t == "decl":
                self.line = item.get("line", 0)
                self.declare(item, self.genv, is_global=True)
        main = self.funcs.get("main")
        if not main or main["body"] is None:
            raise RuntimeFault("no_main", 0)
        try:
            value, _ = self.call_user(main, [], self.genv, main.get("line", 0))
        except ExitSig as sig:
            return sig.code
        return int(value or 0)

    @property
    def output(self) -> str:
        return "".join(self.out)

    def write(self, text: str) -> None:
        self.out_len += len(text)
        if self.out_len > self.max_output:
            self.out.append(text[: max(0, self.max_output - (self.out_len - len(text)))])
            raise RuntimeFault("output_limit", self.line)
        self.out.append(text)

    def tick(self) -> None:
        self.steps += 1
        if self.steps > self.max_steps:
            raise RuntimeFault("step_limit", self.line)

    # ── declarations ──
    def declare(self, node: dict, env: Env, is_global: bool = False) -> None:
        vtype = node["vtype"]
        name = node["name"]
        if base_type(vtype) == "auto":
            if node.get("init") is None:
                raise RuntimeFault("auto_needs_init", self.line, name=name)
            value, t = self.eval(node["init"], env)
            vtype = "string" if t == "cstr" else t
            env.vars[name] = Var(vtype, convert(value, vtype, self.line), node.get("const", False), name)
            return
        if node.get("array"):
            if node.get("size") is not None:
                size_v, size_t = self.eval(node["size"], env)
                if not is_int(size_t):
                    raise RuntimeFault("array_size_int", self.line, name=name)
                size = int(size_v)
            elif node.get("list") is not None:
                size = len(node["list"])
            elif node.get("init") is not None and node["init"]["type"] == "str":
                size = len(unescape(node["init"]["value"])) + 1
            else:
                raise RuntimeFault("array_size_missing", self.line, name=name)
            if size <= 0 or size > 100_000:
                raise RuntimeFault("array_size_invalid", self.line, name=name, size=size)
            fill = default_value(vtype) if is_global else None
            arr = CArray(base_type(vtype), [fill] * size)
            if node.get("list") is not None:
                if len(node["list"]) > size:
                    raise RuntimeFault("too_many_initializers", self.line, name=name)
                arr.items = [default_value(vtype)] * size
                for i, e in enumerate(node["list"]):
                    arr.items[i] = convert(self.eval(e, env)[0], vtype, self.line)
            elif node.get("init") is not None:
                if node["init"]["type"] != "str" or base_type(vtype) != "char":
                    raise RuntimeFault("array_init", self.line, name=name)
                arr.items = [0] * size
                arr.set_cstring(unescape(node["init"]["value"]), self.line)
            env.vars[name] = Var(vtype + "[]", arr, node.get("const", False), name)
            return
        if is_vector(vtype):
            elem = vector_elem(vtype)
            items: list = []
            if node.get("ctor"):
                n = int(self.eval(node["ctor"][0], env)[0])
                if n < 0 or n > 1_000_000:
                    raise RuntimeFault("array_size_invalid", self.line, name=name, size=n)
                fill = (
                    convert(self.eval(node["ctor"][1], env)[0], elem, self.line)
                    if len(node["ctor"]) > 1
                    else default_value(elem)
                )
                items = [fill if not isinstance(fill, (CppStr, Vector)) else convert(fill, elem) for _ in range(n)]
            elif node.get("list") is not None:
                items = [convert(self.eval(e, env)[0], elem, self.line) for e in node["list"]]
            elif node.get("init") is not None:
                value, _ = self.eval(node["init"], env)
                if not isinstance(value, Vector):
                    raise RuntimeFault("type_mismatch", self.line, expected=vtype, got="value")
                items = list(value.items)
            env.vars[name] = Var(vtype, Vector(elem, items), node.get("const", False), name)
            return
        if is_string(vtype):
            value = CppStr("")
            if node.get("init") is not None:
                value = convert(self.eval(node["init"], env)[0], vtype, self.line)
            elif node.get("ctor"):
                args = [self.eval(a, env) for a in node["ctor"]]
                if len(args) == 2:
                    value = CppStr(chr(int(args[1][0]) & 0xFF) * int(args[0][0]))
                else:
                    value = convert(args[0][0], vtype, self.line)
            env.vars[name] = Var(vtype, value, node.get("const", False), name)
            return
        value = default_value(vtype) if is_global else None
        init = node.get("init")
        if init is None and node.get("ctor"):
            init = node["ctor"][0]
        if init is not None:
            v, t = self.eval(init, env)
            if isinstance(v, (CppStr, CArray, Vector)) or t == "cstr":
                raise RuntimeFault("type_mismatch", self.line, expected=vtype, got="text")
            value = convert(v, vtype, self.line)
        env.vars[name] = Var(base_type(vtype), value, node.get("const", False), name)

    # ── statements ──
    def exec_block(self, stmts: list, env: Env, new_scope: bool = True) -> None:
        scope = Env(env) if new_scope else env
        for stmt in stmts:
            self.exec(stmt, scope)

    def exec(self, node: dict, env: Env) -> None:
        t = node["type"]
        if "line" in node:
            self.line = node["line"]
        self.tick()
        if t == "decl":
            self.declare(node, env)
        elif t == "assign":
            self.assign(node["target"], node["op"], node["value"], env)
        elif t == "incr":
            self.incdec(node["target"], node["op"], node["prefix"], env)
        elif t == "exprstmt":
            self.eval(node["expr"], env)
        elif t == "printf":
            self.do_printf(node["format"], node["args"], env)
        elif t == "scanf":
            self.do_scanf(node["format"], node["args"], env)
        elif t == "cout":
            self.do_cout(node["items"], env)
        elif t == "cin":
            self.do_cin(node["targets"], env)
        elif t == "if":
            for branch in node["branches"]:
                if self.truthy(self.eval(branch["cond"], env)):
                    self.exec_block(branch["body"], env)
                    return
            if node.get("orelse") is not None:
                self.exec_block(node["orelse"], env)
        elif t == "while":
            while self.truthy(self.eval(node["cond"], env)):
                self.line = node.get("line", self.line)
                self.tick()
                try:
                    self.exec_block(node["body"], env)
                except BreakSig:
                    break
                except ContinueSig:
                    continue
        elif t == "dowhile":
            while True:
                self.tick()
                try:
                    self.exec_block(node["body"], env)
                except BreakSig:
                    break
                except ContinueSig:
                    pass
                if not self.truthy(self.eval(node["cond"], env)):
                    break
        elif t == "for":
            scope = Env(env)
            if node.get("init") is not None:
                self.exec(node["init"], scope)
            while node.get("cond") is None or self.truthy(self.eval(node["cond"], scope)):
                self.line = node.get("line", self.line)
                self.tick()
                try:
                    self.exec_block(node["body"], scope)
                except BreakSig:
                    break
                except ContinueSig:
                    pass
                if node.get("update") is not None:
                    self.exec(node["update"], scope)
        elif t == "foreach":
            self.do_foreach(node, env)
        elif t == "return":
            value = self.eval(node["value"], env) if node.get("value") is not None else (None, "void")
            raise ReturnSig(value)
        elif t == "break":
            raise BreakSig()
        elif t == "continue":
            raise ContinueSig()
        elif t in ("comment", "include", "using"):
            return
        elif t == "define":
            self.defines[node["name"]] = node["value"]
        elif t == "raw":
            raise RuntimeFault("unsupported_line", self.line, text=node.get("text", ""))
        else:
            raise RuntimeFault("unsupported", self.line, what=t)

    def do_foreach(self, node: dict, env: Env) -> None:
        container, _ = self.eval(node["iter"], env)
        if isinstance(container, Vector):
            items, elem = container.items, container.elem
        elif isinstance(container, CArray):
            items, elem = container.items, container.elem
        elif isinstance(container, CppStr):
            items, elem = None, "char"
        else:
            raise RuntimeFault("not_iterable", self.line)
        vtype = elem if base_type(node["vtype"]) == "auto" else node["vtype"]
        length = len(container.s) if items is None else len(items)
        i = 0
        while i < (len(container.s) if items is None else len(items)):
            self.tick()
            scope = Env(env)
            current = ord(container.s[i]) if items is None else items[i]
            if current is None:
                raise RuntimeFault("uninitialized_element", self.line, index=i)
            scope.vars[node["name"]] = Var(base_type(vtype), convert(current, vtype, self.line), False, node["name"])
            try:
                self.exec_block(node["body"], scope, new_scope=False)
            except BreakSig:
                break
            except ContinueSig:
                pass
            finally:
                if node.get("ref"):
                    new_value = scope.vars[node["name"]].value
                    if items is None:
                        s = container.s
                        container.s = s[:i] + chr(int(new_value) & 0xFF) + s[i + 1 :]
                    else:
                        items[i] = convert(new_value, elem, self.line)
            i += 1
        del length

    # ── assignment ──
    def lvalue(self, node: dict, env: Env) -> LValue:
        t = node["type"]
        if t == "var":
            name = node["name"]
            var = env.lookup(name)
            if var is None:
                raise RuntimeFault("undeclared", self.line, name=name)

            def get(v=var):
                return v.value

            def set_(value, v=var):
                v.value = value

            return LValue(get, set_, var.vtype, name, var.const)
        if t == "index":
            container, ctype = self.eval(node["obj"], env)
            idx_v, idx_t = self.eval(node["index"], env)
            if not is_int(idx_t):
                raise RuntimeFault("index_int", self.line)
            i = int(idx_v)
            if isinstance(container, (CArray, Vector)):
                if i < 0 or i >= len(container.items):
                    raise RuntimeFault("out_of_bounds", self.line, index=i, size=len(container.items))
                items = container.items

                def get(items=items, i=i):
                    return items[i]

                def set_(value, items=items, i=i):
                    items[i] = value

                return LValue(get, set_, container.elem, "", False)
            if isinstance(container, CppStr):
                if i < 0 or i >= len(container.s):
                    raise RuntimeFault("out_of_bounds", self.line, index=i, size=len(container.s))

                def get(c=container, i=i):
                    return ord(c.s[i])

                def set_(value, c=container, i=i):
                    c.s = c.s[:i] + chr(int(value) & 0xFF) + c.s[i + 1 :]

                return LValue(get, set_, "char", "", False)
            raise RuntimeFault("not_array", self.line)
        raise RuntimeFault("not_lvalue", self.line)

    def store(self, lv: LValue, value, vtype: str | None = None) -> None:
        if lv.const:
            raise RuntimeFault("assign_const", self.line, name=lv.name)
        target = lv.vtype
        if target.endswith("[]"):
            raise RuntimeFault("assign_array", self.line, name=lv.name)
        if (vtype == "cstr" or isinstance(value, (CppStr, CArray))) and not is_string(target):
            if not (is_int(target) and isinstance(value, int)):
                raise RuntimeFault("type_mismatch", self.line, expected=target, got="text")
        lv.set(convert(value, target, self.line))

    def assign(self, target: dict, op: str, value_node: dict, env: Env):
        lv = self.lvalue(target, env)
        value, vtype = self.eval(value_node, env)
        if op != "=":
            current = lv.get()
            if current is None:
                raise RuntimeFault("uninitialized", self.line, name=lv.name)
            value, vtype = self.binary(op[:-1], (current, base_type(lv.vtype)), (value, vtype))
        self.store(lv, value, vtype)
        return lv.get(), base_type(lv.vtype)

    def incdec(self, target: dict, op: str, prefix: bool, env: Env):
        lv = self.lvalue(target, env)
        old = lv.get()
        if old is None:
            raise RuntimeFault("uninitialized", self.line, name=lv.name)
        new, _ = self.binary("+" if op == "++" else "-", (old, base_type(lv.vtype)), (1, "int"))
        self.store(lv, new)
        return (lv.get() if prefix else old), base_type(lv.vtype)

    # ── expressions ──
    def truthy(self, tv) -> bool:
        value, vtype = tv
        if value is STREAM_IN:
            return not self.cin_failed
        if isinstance(value, (CppStr, Vector)):
            raise RuntimeFault("bad_condition", self.line)
        if value is None:
            raise RuntimeFault("uninitialized", self.line, name="")
        return value != 0

    def eval(self, node: dict, env: Env):
        t = node["type"]
        if t == "num":
            return parse_number(node["value"])
        if t == "str":
            return unescape(node["value"]), "cstr"
        if t == "char":
            return ord(unescape(node["value"])[0]) & 0xFF if node["value"] else 0, "char"
        if t == "bool":
            return (1 if node["value"] else 0), "bool"
        if t == "var":
            return self.eval_name(node["name"], env)
        if t == "bin":
            op = node["op"]
            if op in ("=", "+=", "-=", "*=", "/=", "%=", "<<=", ">>="):
                return self.assign(node["left"], op, node["right"], env)
            if op == "&&":
                if not self.truthy(self.eval(node["left"], env)):
                    return 0, self.bool_type()
                return (1 if self.truthy(self.eval(node["right"], env)) else 0), self.bool_type()
            if op == "||":
                if self.truthy(self.eval(node["left"], env)):
                    return 1, self.bool_type()
                return (1 if self.truthy(self.eval(node["right"], env)) else 0), self.bool_type()
            left = self.eval(node["left"], env)
            if left[0] is STREAM_IN and op == ">>":
                self.do_cin([node["right"]], env)
                return STREAM_IN, "stream"
            if left[0] is STREAM_OUT and op == "<<":
                self.do_cout([node["right"]], env)
                return STREAM_OUT, "stream"
            right = self.eval(node["right"], env)
            return self.binary(op, left, right)
        if t == "un":
            op = node["op"]
            if op == "&":
                return self.lvalue(node["expr"], env), "ref"
            value, vtype = self.eval(node["expr"], env)
            if value is None:
                raise RuntimeFault("uninitialized", self.line, name=node["expr"].get("name", ""))
            if op == "!":
                return (0 if self.truthy((value, vtype)) else 1), self.bool_type()
            if isinstance(value, (CppStr, CArray, Vector, str)):
                raise RuntimeFault("type_mismatch", self.line, expected="number", got="text")
            if op == "-":
                rt = usual_type(vtype, "int")
                return (-value if is_float(rt) else wrap_int(-int(value), rt)), rt
            if op == "+":
                return value, usual_type(vtype, "int")
            if op == "~":
                rt = usual_type(vtype, "int")
                return wrap_int(~int(value), rt), rt
        if t == "incdec":
            return self.incdec(node["target"], node["op"], node["prefix"], env)
        if t == "cast":
            value, vtype = self.eval(node["expr"], env)
            target = base_type(node["vtype"])
            if value is None:
                raise RuntimeFault("uninitialized", self.line, name="")
            return convert(value, target, self.line), target
        if t == "call":
            return self.call(node, env)
        if t == "mcall":
            return self.method(node, env)
        if t == "index":
            lv = self.lvalue(node, env)
            value = lv.get()
            if value is None:
                raise RuntimeFault("uninitialized_element", self.line, index=0)
            return value, base_type(lv.vtype)
        if t == "ternary":
            if self.truthy(self.eval(node["cond"], env)):
                return self.eval(node["then"], env)
            return self.eval(node["else"], env)
        if t == "slot":
            raise RuntimeFault("empty_slot", self.line)
        raise RuntimeFault("unsupported", self.line, what=t)

    def bool_type(self) -> str:
        return "bool" if self.lang == "cpp" else "int"

    def eval_name(self, name: str, env: Env):
        plain = name[5:] if name.startswith("std::") else name
        var = env.lookup(name) or (env.lookup(plain) if plain != name else None)
        if var is not None:
            if var.value is None and not var.vtype.endswith("[]"):
                raise RuntimeFault("uninitialized", self.line, name=name)
            vtype = var.vtype
            if vtype.endswith("[]"):
                return var.value, "array"
            return var.value, base_type(vtype)
        if plain in self.defines:
            return self.eval(self.defines[plain], env)
        if plain == "endl":
            return ENDL, "manip"
        if plain == "fixed":
            return FIXED, "manip"
        if plain == "cout":
            return STREAM_OUT, "stream"
        if plain == "cin":
            return STREAM_IN, "stream"
        if plain in NAMES and "value" in NAMES[plain]:
            return NAMES[plain]["value"]
        raise RuntimeFault("undeclared", self.line, name=name)

    def binary(self, op: str, left, right):
        a, ta = left
        b, tb = right
        if a is None or b is None:
            raise RuntimeFault("uninitialized", self.line, name="")
        # Pointer-style arithmetic used only for sort(a, a + n) / reverse(...)
        if isinstance(a, CArray) and op in ("+", "-") and isinstance(b, int):
            return Iter(a, b if op == "+" else -b), "iter"
        if isinstance(a, Iter) and op in ("+", "-") and isinstance(b, int):
            return Iter(a.container, a.pos + (b if op == "+" else -b)), "iter"
        textual = (CppStr, str, CArray)
        if isinstance(a, textual) or isinstance(b, textual):
            return self.text_binary(op, left, right)
        if isinstance(a, (Vector, Iter)) or isinstance(b, (Vector, Iter)):
            raise RuntimeFault("type_mismatch", self.line, expected="number", got="vector")
        bt = self.bool_type()
        if op in ("==", "!=", "<", ">", "<=", ">="):
            ct = usual_type(ta, tb)
            if not is_float(ct):
                a, b = wrap_int(int(a), ct), wrap_int(int(b), ct)
            result = {"==": a == b, "!=": a != b, "<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b}[op]
            return (1 if result else 0), bt
        rt = usual_type(ta, tb)
        if is_float(rt):
            a, b = float(a), float(b)
            if op == "+":
                r = a + b
            elif op == "-":
                r = a - b
            elif op == "*":
                r = a * b
            elif op == "/":
                if b == 0:
                    r = math.nan if a == 0 else math.copysign(math.inf, a) * math.copysign(1, b)
                else:
                    r = a / b
            elif op == "%":
                raise RuntimeFault("mod_float", self.line)
            else:
                raise RuntimeFault("bitwise_float", self.line, op=op)
            return (to_float32(r) if rt == "float" else r), rt
        a, b = wrap_int(int(a), rt), wrap_int(int(b), rt)
        if op == "+":
            r = a + b
        elif op == "-":
            r = a - b
        elif op == "*":
            r = a * b
        elif op in ("/", "%"):
            if b == 0:
                raise RuntimeFault("div_zero", self.line)
            q = abs(a) // abs(b)
            if (a < 0) != (b < 0):
                q = -q
            r = q if op == "/" else a - b * q
        elif op == "&":
            r = a & b
        elif op == "|":
            r = a | b
        elif op == "^":
            r = a ^ b
        elif op == "<<":
            r = a << (b & 63)
        elif op == ">>":
            r = a >> (b & 63)
        else:
            raise RuntimeFault("unsupported", self.line, what=op)
        return wrap_int(r, rt), rt

    def text_of(self, value) -> str | None:
        if isinstance(value, CppStr):
            return value.s
        if isinstance(value, str):
            return value
        if isinstance(value, CArray):
            return value.cstring()
        return None

    def text_binary(self, op: str, left, right):
        a, ta = left
        b, tb = right
        sa, sb = self.text_of(a), self.text_of(b)
        is_cpp = isinstance(a, CppStr) or isinstance(b, CppStr)
        if op == "+" and is_cpp:
            if sb is None and isinstance(b, int):
                sb = chr(b & 0xFF)
            if sa is None and isinstance(a, int):
                sa = chr(a & 0xFF)
            if sa is None or sb is None:
                raise RuntimeFault("type_mismatch", self.line, expected="string", got="number")
            return CppStr(sa + sb), "string"
        if op in ("==", "!=", "<", ">", "<=", ">=") and is_cpp and sa is not None and sb is not None:
            result = {"==": sa == sb, "!=": sa != sb, "<": sa < sb, ">": sa > sb, "<=": sa <= sb, ">=": sa >= sb}[op]
            return (1 if result else 0), self.bool_type()
        if op in ("==", "!=") and not is_cpp:
            raise RuntimeFault("compare_cstrings", self.line)
        raise RuntimeFault("type_mismatch", self.line, expected="number", got="text")

    # ── calls ──
    def call(self, node: dict, env: Env):
        name = node["name"]
        plain = name[5:] if name.startswith("std::") else name
        fn = self.funcs.get(name)
        if fn is not None and fn["body"] is not None:
            return self.call_user(fn, node["args"], env, self.line)
        if fn is not None:
            raise RuntimeFault("undefined_function", self.line, name=name)
        handler = getattr(self, f"lib_{plain}", None)
        if handler is None:
            raise RuntimeFault("undeclared_function", self.line, name=name)
        return handler(node["args"], env)

    def call_user(self, fn: dict, arg_nodes: list, env: Env, line: int):
        self.depth += 1
        if self.depth > 600:
            raise RuntimeFault("stack_overflow", line, name=fn["name"])
        try:
            if len(arg_nodes) != len(fn["params"]):
                raise RuntimeFault("arg_count", line, name=fn["name"], expected=len(fn["params"]), got=len(arg_nodes))
            frame = Env(self.genv)
            for param, arg in zip(fn["params"], arg_nodes, strict=True):
                if param["ref"]:
                    frame.vars[param["name"]] = RefVar(self.lvalue(arg, env), param["name"])
                elif param["array"]:
                    value, _ = self.eval(arg, env)
                    if not isinstance(value, (CArray, Vector)):
                        raise RuntimeFault("expected_array", line, name=param["name"])
                    frame.vars[param["name"]] = Var(
                        param["vtype"] + "[]", value, param.get("const", False), param["name"]
                    )
                else:
                    value, vtype = self.eval(arg, env)
                    if value is None:
                        raise RuntimeFault("uninitialized", line, name="")
                    if vtype == "cstr" and not is_string(param["vtype"]):
                        raise RuntimeFault("type_mismatch", line, expected=param["vtype"], got="text")
                    frame.vars[param["name"]] = Var(
                        base_type(param["vtype"]),
                        convert(value, param["vtype"], line),
                        param.get("const", False),
                        param["name"],
                    )
            saved_line = self.line
            try:
                self.exec_block(fn["body"], frame, new_scope=False)
            except ReturnSig as ret:
                self.line = saved_line
                if fn["ret"] == "void":
                    return None, "void"
                value, vtype = ret.value
                if value is None:
                    raise RuntimeFault("missing_return_value", line, name=fn["name"]) from None
                return convert(value, fn["ret"], line), base_type(fn["ret"])
            self.line = saved_line
            if fn["ret"] == "void":
                return None, "void"
            if fn["name"] == "main":
                return 0, "int"
            raise RuntimeFault("no_return", line, name=fn["name"])
        finally:
            self.depth -= 1

    def args(self, nodes: list, env: Env):
        return [self.eval(n, env) for n in nodes]

    def num(self, tv, name: str):
        value, vtype = tv
        if not isinstance(value, (int, float)) or isinstance(value, bool) and False:
            raise RuntimeFault("type_mismatch", self.line, expected="number", got="text")
        return value

    def text_arg(self, tv) -> str:
        text = self.text_of(tv[0])
        if text is None:
            raise RuntimeFault("type_mismatch", self.line, expected="string", got="number")
        return text

    def array_arg(self, tv) -> CArray:
        if not isinstance(tv[0], CArray):
            raise RuntimeFault("expected_array", self.line, name="")
        return tv[0]

    # stdio
    def do_printf(self, fmt: str, arg_nodes: list, env: Env) -> int:
        values = []
        for n in arg_nodes:
            value, vtype = self.eval(n, env)
            if value is None:
                raise RuntimeFault("uninitialized", self.line, name=n.get("name", ""))
            values.append((value, vtype))
        text = c_printf(unescape(fmt), values, self.line)
        self.write(text)
        return len(text)

    def scanf_targets(self, arg_nodes: list, env: Env) -> list:
        targets = []
        for n in arg_nodes:
            if n["type"] == "un" and n["op"] == "&":
                targets.append(self.lvalue(n["expr"], env))
                continue
            value, vtype = self.eval(n, env)
            if isinstance(value, CArray):
                targets.append(value)
            elif isinstance(value, LValue):
                targets.append(value)
            else:
                raise RuntimeFault("scanf_needs_amp", self.line, name=n.get("name", ""))
        return targets

    def do_scanf(self, fmt: str, arg_nodes: list, env: Env) -> int:
        return c_scanf(self.input, unescape(fmt), self.scanf_targets(arg_nodes, env), self.line)

    def lib_printf(self, args, env):
        if not args or args[0]["type"] != "str":
            fmt = self.text_arg(self.eval(args[0], env))
            return self.do_printf_text(fmt, args[1:], env), "int"
        return self.do_printf(args[0]["value"], args[1:], env), "int"

    def do_printf_text(self, fmt: str, arg_nodes: list, env: Env) -> int:
        text = c_printf(fmt, [self.eval(n, env) for n in arg_nodes], self.line)
        self.write(text)
        return len(text)

    def lib_scanf(self, args, env):
        if not args or args[0]["type"] != "str":
            raise RuntimeFault("scanf_format", self.line)
        return self.do_scanf(args[0]["value"], args[1:], env), "int"

    def lib_puts(self, args, env):
        self.write(self.text_arg(self.eval(args[0], env)) + "\n")
        return 1, "int"

    def lib_putchar(self, args, env):
        c = int(self.eval(args[0], env)[0])
        self.write(chr(c & 0xFF))
        return c, "int"

    def lib_getchar(self, args, env):
        return self.input.read_char(), "int"

    # stdlib
    def lib_abs(self, args, env):
        value, vtype = self.eval(args[0], env)
        if is_float(vtype):
            return (abs(value), vtype) if self.lang == "cpp" else (abs(int(value)), "int")
        return abs(int(value)), usual_type(vtype, "int")

    def lib_labs(self, args, env):
        return abs(int(self.eval(args[0], env)[0])), "long"

    def lib_atoi(self, args, env):
        text = self.text_arg(self.eval(args[0], env)).strip()
        digits = ""
        for i, ch in enumerate(text):
            if ch.isdigit() or (i == 0 and ch in "+-"):
                digits += ch
            else:
                break
        try:
            return wrap_int(int(digits), "int"), "int"
        except ValueError:
            return 0, "int"

    def lib_atof(self, args, env):
        try:
            return float(self.text_arg(self.eval(args[0], env)).strip()), "double"
        except ValueError:
            return 0.0, "double"

    def lib_rand(self, args, env):
        self.rand_state = (self.rand_state * 1103515245 + 12345) & 0x7FFFFFFF
        return self.rand_state, "int"

    def lib_srand(self, args, env):
        self.rand_state = int(self.eval(args[0], env)[0]) & 0x7FFFFFFF
        return None, "void"

    def lib_exit(self, args, env):
        raise ExitSig(int(self.eval(args[0], env)[0]))

    def lib_time(self, args, env):
        return 1_700_000_000, "long"

    # string.h
    def lib_strlen(self, args, env):
        return len(self.text_arg(self.eval(args[0], env))), "size_t"

    def lib_strcpy(self, args, env):
        dst = self.array_arg(self.eval(args[0], env))
        dst.set_cstring(self.text_arg(self.eval(args[1], env)), self.line)
        return dst, "array"

    def lib_strncpy(self, args, env):
        dst = self.array_arg(self.eval(args[0], env))
        src = self.text_arg(self.eval(args[1], env))
        n = int(self.eval(args[2], env)[0])
        for i in range(n):
            if i >= len(dst.items):
                raise RuntimeFault("buffer_overflow", self.line, size=len(dst.items), needed=n)
            dst.items[i] = ord(src[i]) if i < len(src) else 0
        return dst, "array"

    def lib_strcat(self, args, env):
        dst = self.array_arg(self.eval(args[0], env))
        dst.set_cstring(dst.cstring() + self.text_arg(self.eval(args[1], env)), self.line)
        return dst, "array"

    @staticmethod
    def _cmp(a: str, b: str) -> int:
        for x, y in zip(a, b, strict=False):
            if x != y:
                return ord(x) - ord(y)
        return len(a) - len(b) if len(a) == len(b) else (ord(a[len(b)]) if len(a) > len(b) else -ord(b[len(a)]))

    def lib_strcmp(self, args, env):
        return self._cmp(self.text_arg(self.eval(args[0], env)), self.text_arg(self.eval(args[1], env))), "int"

    def lib_strncmp(self, args, env):
        n = int(self.eval(args[2], env)[0])
        a = self.text_arg(self.eval(args[0], env))[:n]
        b = self.text_arg(self.eval(args[1], env))[:n]
        return self._cmp(a, b), "int"

    # math.h
    def _math1(self, args, env, fn):
        x = float(self.num(self.eval(args[0], env), ""))
        try:
            return fn(x), "double"
        except (ValueError, OverflowError):
            return math.nan, "double"

    def lib_sqrt(self, a, e):
        return self._math1(a, e, lambda x: math.sqrt(x) if x >= 0 else math.nan)

    def lib_fabs(self, a, e):
        return self._math1(a, e, abs)

    def lib_floor(self, a, e):
        return self._math1(a, e, lambda x: float(math.floor(x)))

    def lib_ceil(self, a, e):
        return self._math1(a, e, lambda x: float(math.ceil(x)))

    def lib_round(self, a, e):
        return self._math1(a, e, lambda x: float(math.floor(abs(x) + 0.5)) * (1 if x >= 0 else -1))

    def lib_trunc(self, a, e):
        return self._math1(a, e, lambda x: float(math.trunc(x)))

    def lib_sin(self, a, e):
        return self._math1(a, e, math.sin)

    def lib_cos(self, a, e):
        return self._math1(a, e, math.cos)

    def lib_tan(self, a, e):
        return self._math1(a, e, math.tan)

    def lib_atan(self, a, e):
        return self._math1(a, e, math.atan)

    def lib_log(self, a, e):
        return self._math1(a, e, lambda x: math.log(x) if x > 0 else (-math.inf if x == 0 else math.nan))

    def lib_log10(self, a, e):
        return self._math1(a, e, lambda x: math.log10(x) if x > 0 else (-math.inf if x == 0 else math.nan))

    def lib_log2(self, a, e):
        return self._math1(a, e, lambda x: math.log2(x) if x > 0 else (-math.inf if x == 0 else math.nan))

    def lib_exp(self, a, e):
        return self._math1(a, e, math.exp)

    def lib_cbrt(self, a, e):
        return self._math1(a, e, lambda x: math.copysign(abs(x) ** (1 / 3), x))

    def _math2(self, args, env, fn):
        x = float(self.num(self.eval(args[0], env), ""))
        y = float(self.num(self.eval(args[1], env), ""))
        try:
            return fn(x, y), "double"
        except (ValueError, OverflowError, ZeroDivisionError):
            return math.nan, "double"

    def lib_pow(self, a, e):
        return self._math2(a, e, math.pow)

    def lib_atan2(self, a, e):
        return self._math2(a, e, math.atan2)

    def lib_fmod(self, a, e):
        return self._math2(a, e, math.fmod)

    def lib_hypot(self, a, e):
        return self._math2(a, e, math.hypot)

    # ctype.h
    def _ctype(self, args, env, fn):
        c = int(self.eval(args[0], env)[0])
        return (1 if 0 <= c < 256 and fn(chr(c)) else 0), "int"

    def lib_isdigit(self, a, e):
        return self._ctype(a, e, lambda ch: ch in "0123456789")

    def lib_isalpha(self, a, e):
        return self._ctype(a, e, lambda ch: ch.isascii() and ch.isalpha())

    def lib_isalnum(self, a, e):
        return self._ctype(a, e, lambda ch: ch.isascii() and ch.isalnum())

    def lib_isspace(self, a, e):
        return self._ctype(a, e, lambda ch: ch in " \t\n\r\f\v")

    def lib_isupper(self, a, e):
        return self._ctype(a, e, lambda ch: "A" <= ch <= "Z")

    def lib_islower(self, a, e):
        return self._ctype(a, e, lambda ch: "a" <= ch <= "z")

    def lib_ispunct(self, a, e):
        return self._ctype(a, e, lambda ch: ch.isascii() and not ch.isalnum() and ch.isprintable() and ch != " ")

    def lib_toupper(self, args, env):
        c = int(self.eval(args[0], env)[0])
        return (c - 32 if 97 <= c <= 122 else c), "int"

    def lib_tolower(self, args, env):
        c = int(self.eval(args[0], env)[0])
        return (c + 32 if 65 <= c <= 90 else c), "int"

    # C++ <string>
    def lib_to_string(self, args, env):
        value, vtype = self.eval(args[0], env)
        if is_float(vtype):
            return CppStr(f"{float(value):f}"), "string"
        return CppStr(str(int(value))), "string"

    def lib_stoi(self, args, env):
        text = self.text_arg(self.eval(args[0], env)).strip()
        try:
            digits = ""
            for i, ch in enumerate(text):
                if ch.isdigit() or (i == 0 and ch in "+-"):
                    digits += ch
                else:
                    break
            return wrap_int(int(digits), "int"), "int"
        except ValueError:
            raise RuntimeFault("invalid_argument", self.line, name="stoi") from None

    def lib_stod(self, args, env):
        try:
            return float(self.text_arg(self.eval(args[0], env)).strip()), "double"
        except ValueError:
            raise RuntimeFault("invalid_argument", self.line, name="stod") from None

    def lib_getline(self, args, env):
        stream, _ = self.eval(args[0], env)
        if stream is not STREAM_IN:
            raise RuntimeFault("getline_cin", self.line)
        lv = self.lvalue(args[1], env)
        line = None if self.cin_failed else self.input.read_line()
        if line is None:
            self.cin_failed = True
            return STREAM_IN, "stream"
        lv.set(CppStr(line))
        return STREAM_IN, "stream"

    # C++ <algorithm>
    def _range(self, args, env):
        first, _ = self.eval(args[0], env)
        last, _ = self.eval(args[1], env)
        if isinstance(first, CArray):
            first = Iter(first, 0)
        if not isinstance(first, Iter) or not isinstance(last, Iter) or first.container is not last.container:
            raise RuntimeFault("bad_range", self.line)
        container = first.container
        size = len(container.s) if isinstance(container, CppStr) else len(container.items)
        if not (0 <= first.pos <= last.pos <= size):
            raise RuntimeFault("bad_range", self.line)
        return container, first.pos, last.pos

    def lib_sort(self, args, env):
        container, a, b = self._range(args, env)
        if isinstance(container, CppStr):
            container.s = container.s[:a] + "".join(sorted(container.s[a:b])) + container.s[b:]
        else:
            part = container.items[a:b]
            if any(x is None for x in part):
                raise RuntimeFault("uninitialized_element", self.line, index=0)
            key = (lambda s: s.s) if part and isinstance(part[0], CppStr) else None
            container.items[a:b] = sorted(part, key=key)
        return None, "void"

    def lib_reverse(self, args, env):
        container, a, b = self._range(args, env)
        if isinstance(container, CppStr):
            container.s = container.s[:a] + container.s[a:b][::-1] + container.s[b:]
        else:
            container.items[a:b] = container.items[a:b][::-1]
        return None, "void"

    def lib_count(self, args, env):
        container, a, b = self._range(args, env)
        target, _ = self.eval(args[2], env)
        if isinstance(container, CppStr):
            return container.s[a:b].count(chr(int(target))), "long"
        if isinstance(target, CppStr):
            return sum(1 for x in container.items[a:b] if isinstance(x, CppStr) and x.s == target.s), "long"
        return sum(1 for x in container.items[a:b] if x == target), "long"

    def lib_accumulate(self, args, env):
        container, a, b = self._range(args, env)
        total, ttype = self.eval(args[2], env)
        for x in container.items[a:b]:
            total, ttype = self.binary("+", (total, ttype), (x, container.elem))
        return total, ttype

    def lib_max(self, args, env):
        a, b = self.eval(args[0], env), self.eval(args[1], env)
        rt = usual_type(a[1], b[1])
        return (a[0] if a[0] >= b[0] else b[0]), rt

    def lib_min(self, args, env):
        a, b = self.eval(args[0], env), self.eval(args[1], env)
        rt = usual_type(a[1], b[1])
        return (a[0] if a[0] <= b[0] else b[0]), rt

    def lib_swap(self, args, env):
        la, lb = self.lvalue(args[0], env), self.lvalue(args[1], env)
        va, vb = la.get(), lb.get()
        la.set(vb)
        lb.set(va)
        return None, "void"

    def lib_setprecision(self, args, env):
        return ("setprecision", int(self.eval(args[0], env)[0])), "manip"

    # ── methods (std::string / std::vector) ──
    def method(self, node: dict, env: Env):
        obj, otype = self.eval(node["obj"], env)
        name = node["name"]
        args = node["args"]
        if isinstance(obj, CppStr):
            s = obj.s
            if name in ("length", "size"):
                return len(s), "size_t"
            if name == "empty":
                return (1 if not s else 0), "bool"
            if name == "substr":
                pos = int(self.eval(args[0], env)[0])
                if pos > len(s):
                    raise RuntimeFault("out_of_range", self.line, name="substr")
                count = int(self.eval(args[1], env)[0]) if len(args) > 1 else len(s)
                return CppStr(s[pos : pos + count]), "string"
            if name == "push_back":
                obj.s += chr(int(self.eval(args[0], env)[0]) & 0xFF)
                return None, "void"
            if name == "pop_back":
                if not s:
                    raise RuntimeFault("out_of_range", self.line, name="pop_back")
                obj.s = s[:-1]
                return None, "void"
            if name == "at":
                i = int(self.eval(args[0], env)[0])
                if not 0 <= i < len(s):
                    raise RuntimeFault("out_of_range", self.line, name="at")
                return ord(s[i]), "char"
            if name == "find":
                value, vtype = self.eval(args[0], env)
                needle = chr(int(value)) if isinstance(value, int) else self.text_arg((value, vtype))
                idx = s.find(needle)
                return (NPOS if idx < 0 else idx), "size_t"
            if name == "c_str":
                return s, "cstr"
            if name in ("back", "front"):
                if not s:
                    raise RuntimeFault("out_of_range", self.line, name=name)
                return ord(s[-1] if name == "back" else s[0]), "char"
            if name == "append":
                obj.s += self.text_arg(self.eval(args[0], env))
                return obj, "string"
            if name == "clear":
                obj.s = ""
                return None, "void"
            if name == "begin":
                return Iter(obj, 0), "iter"
            if name == "end":
                return Iter(obj, len(s)), "iter"
        if isinstance(obj, Vector):
            items = obj.items
            if name == "push_back":
                value, vtype = self.eval(args[0], env)
                if value is None:
                    raise RuntimeFault("uninitialized", self.line, name="")
                items.append(convert(value, obj.elem, self.line))
                if len(items) > 1_000_000:
                    raise RuntimeFault("array_size_invalid", self.line, name="vector", size=len(items))
                return None, "void"
            if name == "pop_back":
                if not items:
                    raise RuntimeFault("out_of_range", self.line, name="pop_back")
                items.pop()
                return None, "void"
            if name == "size":
                return len(items), "size_t"
            if name == "empty":
                return (1 if not items else 0), "bool"
            if name in ("back", "front"):
                if not items:
                    raise RuntimeFault("out_of_range", self.line, name=name)
                return (items[-1] if name == "back" else items[0]), base_type(obj.elem)
            if name == "clear":
                items.clear()
                return None, "void"
            if name == "at":
                i = int(self.eval(args[0], env)[0])
                if not 0 <= i < len(items):
                    raise RuntimeFault("out_of_range", self.line, name="at")
                return items[i], base_type(obj.elem)
            if name == "begin":
                return Iter(obj, 0), "iter"
            if name == "end":
                return Iter(obj, len(items)), "iter"
            if name == "resize":
                n = int(self.eval(args[0], env)[0])
                fill = convert(self.eval(args[1], env)[0], obj.elem) if len(args) > 1 else default_value(obj.elem)
                if n < len(items):
                    del items[n:]
                else:
                    items.extend(fill for _ in range(n - len(items)))
                return None, "void"
        raise RuntimeFault("unknown_method", self.line, name=name)

    # ── C++ streams ──
    def do_cout(self, items: list, env: Env) -> None:
        for item in items:
            value, vtype = self.eval(item, env)
            if value is ENDL:
                self.write("\n")
            elif value is FIXED:
                self.fixed = True
            elif vtype == "manip" and isinstance(value, tuple):
                self.precision = value[1]
            elif value is None:
                if vtype == "void":
                    raise RuntimeFault("void_value", self.line)
                raise RuntimeFault("uninitialized", self.line, name=item.get("name", ""))
            elif isinstance(value, CppStr):
                self.write(value.s)
            elif isinstance(value, str):
                self.write(value)
            elif isinstance(value, CArray):
                if value.elem == "char":
                    self.write(value.cstring())
                else:
                    self.write("0x7ffd0000")
            elif isinstance(value, (Vector, Iter)) or value is STREAM_OUT or value is STREAM_IN:
                raise RuntimeFault("cout_bad_value", self.line)
            else:
                self.write(cout_number(value, vtype, self.precision, self.fixed))

    def do_cin(self, targets: list, env: Env) -> None:
        for target in targets:
            lv = self.lvalue(target, env)
            if self.cin_failed:
                continue
            vtype = base_type(lv.vtype)
            if is_int(vtype) and vtype not in ("char", "signed char", "unsigned char"):
                value = self.input.read_int()
            elif is_float(vtype):
                value = self.input.read_float()
            elif vtype in ("char", "signed char", "unsigned char"):
                self.input.skip_ws()
                c = self.input.read_char()
                value = None if c < 0 else c
            elif is_string(vtype):
                word = self.input.read_word()
                value = None if word is None else CppStr(word)
            else:
                raise RuntimeFault("cin_bad_target", self.line)
            if value is None:
                self.cin_failed = True
                if is_int(vtype) or is_float(vtype):
                    lv.set(convert(0, vtype))
                continue
            lv.set(convert(value, vtype, self.line))
