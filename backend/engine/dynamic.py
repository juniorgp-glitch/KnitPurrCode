"""Python and JavaScript for the block editor.

Both languages are translated into the same block tree the C / C++ editor uses (decl, assign, if,
while, for, foreach, func, return, ...) plus a few nodes of their own (print, forrange, list, prop),
and run by a small *dynamic* interpreter with the same safety limits as the C one (steps, output,
recursion depth; no files, no network, no imports). Nothing the student writes is ever executed by
the real Python or JavaScript engines: Python source is only *parsed* with the standard `ast`
module and JavaScript with `esprima`.
"""

from __future__ import annotations

import ast
import math
import re

import esprima

from backend.engine.cio import InputNeeded
from backend.engine.values import RuntimeFault

MAX_STEPS = 300_000
MAX_OUTPUT = 20_000
MAX_DEPTH = 300


class DynSyntaxError(Exception):
    def __init__(self, line: int, message: str):
        super().__init__(message)
        self.line = line
        self.message = message


def N(t: str, line: int | None = None, **kw) -> dict:  # noqa: N802
    node = {"type": t, **kw}
    if line:
        node["line"] = line
    return node


def num(v) -> dict:
    return N("num", value=repr(v) if isinstance(v, float) else str(v))


# ════════════════════════════ Python → blocks ════════════════════════════
PY_BIN = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/", ast.FloorDiv: "//", ast.Mod: "%", ast.Pow: "**"}
PY_CMP = {ast.Eq: "==", ast.NotEq: "!=", ast.Lt: "<", ast.LtE: "<=", ast.Gt: ">", ast.GtE: ">="}


class PyFront:
    def __init__(self):
        self.scopes: list[set] = [set()]

    def parse(self, code: str) -> dict:
        try:
            tree = ast.parse(code)
        except SyntaxError as err:
            raise DynSyntaxError(err.lineno or 1, err.msg or "syntax") from err
        return N("program", body=self.block(tree.body))

    def block(self, stmts) -> list:
        out = []
        for s in stmts:
            node = self.stmt(s)
            if node is not None:
                out.append(node)
        return out

    def stmt(self, s):
        line = getattr(s, "lineno", None)
        if isinstance(s, ast.Pass) or isinstance(s, (ast.Import, ast.ImportFrom)):
            return None
        if isinstance(s, ast.Expr):
            if isinstance(s.value, ast.Constant) and isinstance(s.value.value, str):
                return N("comment", line, text=s.value.value.strip()[:200])
            call = s.value
            if isinstance(call, ast.Call) and isinstance(call.func, ast.Name) and call.func.id == "print":
                sep = end = None
                for kw in call.keywords:
                    if kw.arg == "sep":
                        sep = self.expr(kw.value)
                    elif kw.arg == "end":
                        end = self.expr(kw.value)
                return N("print", line, items=[self.expr(a) for a in call.args], sep=sep, end=end)
            return N("exprstmt", line, expr=self.expr(s.value))
        if isinstance(s, ast.Assign):
            if len(s.targets) != 1:
                raise DynSyntaxError(line, "multiple assignment targets")
            target = s.targets[0]
            if isinstance(target, ast.Name) and target.id not in self.scopes[-1]:
                self.scopes[-1].add(target.id)
                return N("decl", line, vtype="auto", name=target.id, init=self.expr(s.value), const=False)
            return N("assign", line, target=self.expr(target), op="=", value=self.expr(s.value))
        if isinstance(s, ast.AugAssign):
            op = PY_BIN.get(type(s.op))
            if not op:
                raise DynSyntaxError(line, "unsupported operator")
            return N("assign", line, target=self.expr(s.target), op=op + "=", value=self.expr(s.value))
        if isinstance(s, ast.If):
            branches = [N("branch", cond=self.expr(s.test), body=self.block(s.body))]
            orelse = s.orelse
            while len(orelse) == 1 and isinstance(orelse[0], ast.If):
                branches.append(N("branch", cond=self.expr(orelse[0].test), body=self.block(orelse[0].body)))
                orelse = orelse[0].orelse
            return N("if", line, branches=branches, orelse=self.block(orelse) if orelse else None)
        if isinstance(s, ast.While):
            return N("while", line, cond=self.expr(s.test), body=self.block(s.body))
        if isinstance(s, ast.For):
            if not isinstance(s.target, ast.Name):
                raise DynSyntaxError(line, "for needs a single variable")
            self.scopes[-1].add(s.target.id)
            it = s.iter
            if (
                isinstance(it, ast.Call)
                and isinstance(it.func, ast.Name)
                and it.func.id == "range"
                and 1 <= len(it.args) <= 3
            ):
                args = [self.expr(a) for a in it.args]
                start, stop, step = (
                    (num(0), args[0], num(1))
                    if len(args) == 1
                    else (args[0], args[1], args[2] if len(args) == 3 else num(1))
                )
                return N("forrange", line, name=s.target.id, start=start, stop=stop, step=step, body=self.block(s.body))
            return N(
                "foreach", line, vtype="auto", ref=False, name=s.target.id, iter=self.expr(it), body=self.block(s.body)
            )
        if isinstance(s, ast.FunctionDef):
            params = [N("param", vtype="auto", name=a.arg, ref=False, array=False, const=False) for a in s.args.args]
            self.scopes.append({a.arg for a in s.args.args})
            body = self.block(s.body)
            self.scopes.pop()
            self.scopes[-1].add(s.name)
            return N("func", line, ret="auto", name=s.name, params=params, body=body)
        if isinstance(s, ast.Return):
            return N("return", line, value=self.expr(s.value) if s.value is not None else None)
        if isinstance(s, ast.Break):
            return N("break", line)
        if isinstance(s, ast.Continue):
            return N("continue", line)
        if isinstance(s, ast.Global):
            return None
        raise DynSyntaxError(line, f"{type(s).__name__} is not supported in the editor")

    def expr(self, e):
        if isinstance(e, ast.Constant):
            v = e.value
            if isinstance(v, bool):
                return N("bool", value=v)
            if v is None:
                return N("var", name="None")
            if isinstance(v, (int, float)):
                return num(v)
            if isinstance(v, str):
                return N("str", value=v.replace("\\", "\\\\").replace("\n", "\\n").replace('"', '\\"'))
            raise DynSyntaxError(getattr(e, "lineno", 1), "unsupported value")
        if isinstance(e, ast.Name):
            return N("var", getattr(e, "lineno", None), name=e.id)
        if isinstance(e, ast.BinOp):
            op = PY_BIN.get(type(e.op))
            if not op:
                raise DynSyntaxError(e.lineno, "unsupported operator")
            return N("bin", op=op, left=self.expr(e.left), right=self.expr(e.right))
        if isinstance(e, ast.UnaryOp):
            if isinstance(e.op, ast.USub):
                return N("un", op="-", expr=self.expr(e.operand))
            if isinstance(e.op, ast.Not):
                return N("un", op="!", expr=self.expr(e.operand))
            if isinstance(e.op, ast.UAdd):
                return self.expr(e.operand)
        if isinstance(e, ast.BoolOp):
            op = "&&" if isinstance(e.op, ast.And) else "||"
            node = self.expr(e.values[0])
            for v in e.values[1:]:
                node = N("bin", op=op, left=node, right=self.expr(v))
            return node
        if isinstance(e, ast.Compare):
            parts, left = [], e.left
            for op, right in zip(e.ops, e.comparators, strict=True):
                sym = PY_CMP.get(type(op))
                if sym is None:
                    if isinstance(op, (ast.In, ast.NotIn)):
                        call = N("call", name="__in__", args=[self.expr(left), self.expr(right)])
                        parts.append(call if isinstance(op, ast.In) else N("un", op="!", expr=call))
                        left = right
                        continue
                    raise DynSyntaxError(e.lineno, "unsupported comparison")
                parts.append(N("bin", op=sym, left=self.expr(left), right=self.expr(right)))
                left = right
            node = parts[0]
            for p in parts[1:]:
                node = N("bin", op="&&", left=node, right=p)
            return node
        if isinstance(e, ast.IfExp):
            return N("ternary", cond=self.expr(e.test), then=self.expr(e.body), **{"else": self.expr(e.orelse)})
        if isinstance(e, ast.Call):
            args = [self.expr(a) for a in e.args]
            if isinstance(e.func, ast.Name):
                return N("call", getattr(e, "lineno", None), name=e.func.id, args=args)
            if isinstance(e.func, ast.Attribute):
                if isinstance(e.func.value, ast.Name) and e.func.value.id == "math":
                    return N("call", name=f"math.{e.func.attr}", args=args)
                return N("mcall", obj=self.expr(e.func.value), name=e.func.attr, args=args)
        if isinstance(e, ast.Attribute) and isinstance(e.value, ast.Name) and e.value.id == "math":
            return N("var", name=f"math.{e.attr}")
        if isinstance(e, ast.Subscript):
            return N("index", obj=self.expr(e.value), index=self.expr(e.slice))
        if isinstance(e, (ast.List, ast.Tuple)):
            return N("list", items=[self.expr(x) for x in e.elts])
        if isinstance(e, ast.JoinedStr):
            node = None
            for part in e.values:
                if isinstance(part, ast.Constant):
                    piece = self.expr(part)
                else:
                    inner = self.expr(part.value)
                    spec = "".join(c.value for c in part.format_spec.values) if part.format_spec else ""
                    piece = (
                        N("call", name="format", args=[inner, N("str", value=spec)])
                        if spec
                        else N("call", name="str", args=[inner])
                    )
                node = piece if node is None else N("bin", op="+", left=node, right=piece)
            return node or N("str", value="")
        raise DynSyntaxError(getattr(e, "lineno", 1), f"{type(e).__name__} is not supported in the editor")


# ════════════════════════════ JavaScript → blocks ════════════════════════════
class JsFront:
    def parse(self, code: str) -> dict:
        try:
            tree = esprima.parseScript(code, {"loc": True})
        except esprima.Error as err:
            m = re.match(r"Line (\d+): (.*)", str(err))
            raise DynSyntaxError(int(m.group(1)) if m else 1, m.group(2) if m else str(err)) from err
        return N("program", body=self.block(tree.body))

    def block(self, stmts) -> list:
        out = []
        for s in stmts:
            node = self.stmt(s)
            if isinstance(node, list):
                out.extend(node)
            elif node is not None:
                out.append(node)
        return out

    def body(self, s) -> list:
        return self.block(s.body) if s.type == "BlockStatement" else self.block([s])

    def stmt(self, s):
        line = s.loc.start.line if s.loc else None
        t = s.type
        if t == "EmptyStatement":
            return None
        if t == "VariableDeclaration":
            return [
                N(
                    "decl",
                    line,
                    vtype="auto",
                    name=d.id.name,
                    init=self.expr(d.init) if d.init else None,
                    const=s.kind == "const",
                )
                for d in s.declarations
            ]
        if t == "ExpressionStatement":
            e = s.expression
            if e.type == "AssignmentExpression":
                return N("assign", line, target=self.expr(e.left), op=e.operator, value=self.expr(e.right))
            if e.type == "UpdateExpression":
                return N("incr", line, target=self.expr(e.argument), op=e.operator, prefix=e.prefix)
            if (
                e.type == "CallExpression"
                and e.callee.type == "MemberExpression"
                and getattr(e.callee.object, "name", "") == "console"
                and e.callee.property.name == "log"
            ):
                return N("print", line, items=[self.expr(a) for a in e.arguments], sep=None, end=None)
            return N("exprstmt", line, expr=self.expr(e))
        if t == "IfStatement":
            branches = [N("branch", cond=self.expr(s.test), body=self.body(s.consequent))]
            alt = s.alternate
            while alt is not None and alt.type == "IfStatement":
                branches.append(N("branch", cond=self.expr(alt.test), body=self.body(alt.consequent)))
                alt = alt.alternate
            return N("if", line, branches=branches, orelse=self.body(alt) if alt is not None else None)
        if t == "WhileStatement":
            return N("while", line, cond=self.expr(s.test), body=self.body(s.body))
        if t == "DoWhileStatement":
            return N("dowhile", line, body=self.body(s.body), cond=self.expr(s.test))
        if t == "ForStatement":
            init = (
                self.stmt(s.init)
                if s.init and s.init.type == "VariableDeclaration"
                else (self.stmt_expr(s.init, line) if s.init else None)
            )
            if isinstance(init, list):
                init = init[0] if init else None
            return N(
                "for",
                line,
                init=init,
                cond=self.expr(s.test) if s.test else None,
                update=self.stmt_expr(s.update, line) if s.update else None,
                body=self.body(s.body),
            )
        if t == "ForOfStatement":
            name = s.left.declarations[0].id.name if s.left.type == "VariableDeclaration" else s.left.name
            return N(
                "foreach", line, vtype="auto", ref=False, name=name, iter=self.expr(s.right), body=self.body(s.body)
            )
        if t == "FunctionDeclaration":
            params = [N("param", vtype="auto", name=p.name, ref=False, array=False, const=False) for p in s.params]
            return N("func", line, ret="auto", name=s.id.name, params=params, body=self.body(s.body))
        if t == "ReturnStatement":
            return N("return", line, value=self.expr(s.argument) if s.argument else None)
        if t == "BreakStatement":
            return N("break", line)
        if t == "ContinueStatement":
            return N("continue", line)
        if t == "BlockStatement":
            return self.block(s.body)
        raise DynSyntaxError(line or 1, f"{t} is not supported in the editor")

    def stmt_expr(self, e, line):
        if e.type == "AssignmentExpression":
            return N("assign", line, target=self.expr(e.left), op=e.operator, value=self.expr(e.right))
        if e.type == "UpdateExpression":
            return N("incr", line, target=self.expr(e.argument), op=e.operator, prefix=e.prefix)
        return N("exprstmt", line, expr=self.expr(e))

    def expr(self, e):
        t = e.type
        if t == "Literal":
            v = e.value
            if isinstance(v, bool):
                return N("bool", value=v)
            if v is None:
                return N("var", name="null")
            if isinstance(v, (int, float)):
                return num(int(v) if float(v).is_integer() and "." not in (e.raw or "") else v)
            return N("str", value=str(v).replace("\\", "\\\\").replace("\n", "\\n").replace('"', '\\"'))
        if t == "Identifier":
            return N("var", e.loc.start.line if e.loc else None, name=e.name)
        if t in ("BinaryExpression", "LogicalExpression"):
            op = {"===": "==", "!==": "!="}.get(e.operator, e.operator)
            return N("bin", op=op, left=self.expr(e.left), right=self.expr(e.right))
        if t == "UnaryExpression":
            if e.operator in ("-", "!"):
                return N("un", op=e.operator, expr=self.expr(e.argument))
            if e.operator == "+":
                return N("call", name="Number", args=[self.expr(e.argument)])
        if t == "ConditionalExpression":
            return N(
                "ternary", cond=self.expr(e.test), then=self.expr(e.consequent), **{"else": self.expr(e.alternate)}
            )
        if t == "CallExpression":
            args = [self.expr(a) for a in e.arguments]
            if e.callee.type == "Identifier":
                return N("call", e.loc.start.line if e.loc else None, name=e.callee.name, args=args)
            if e.callee.type == "MemberExpression" and not e.callee.computed:
                if getattr(e.callee.object, "name", "") in ("Math", "Number", "String", "console"):
                    return N("call", name=f"{e.callee.object.name}.{e.callee.property.name}", args=args)
                return N("mcall", obj=self.expr(e.callee.object), name=e.callee.property.name, args=args)
        if t == "MemberExpression":
            if e.computed:
                return N("index", obj=self.expr(e.object), index=self.expr(e.property))
            if getattr(e.object, "name", "") == "Math":
                return N("var", name=f"Math.{e.property.name}")
            return N("prop", obj=self.expr(e.object), name=e.property.name)
        if t == "ArrayExpression":
            return N("list", items=[self.expr(x) for x in e.elements])
        if t == "TemplateLiteral":
            node = None
            for i, q in enumerate(e.quasis):
                parts = []
                if q.value.cooked:
                    parts.append(
                        N("str", value=q.value.cooked.replace("\\", "\\\\").replace("\n", "\\n").replace('"', '\\"'))
                    )
                if i < len(e.expressions):
                    parts.append(N("call", name="String", args=[self.expr(e.expressions[i])]))
                for p in parts:
                    node = p if node is None else N("bin", op="+", left=node, right=p)
            return node or N("str", value="")
        if t == "AssignmentExpression":
            raise DynSyntaxError(e.loc.start.line if e.loc else 1, "assignment inside an expression")
        raise DynSyntaxError(e.loc.start.line if e.loc else 1, f"{t} is not supported in the editor")


def parse(code: str, lang: str) -> dict:
    return (PyFront() if lang == "py" else JsFront()).parse(code)


# ════════════════════════════ Dynamic interpreter ════════════════════════════
class Break_(Exception):  # noqa: N801
    pass


class Continue_(Exception):  # noqa: N801
    pass


class Return_(Exception):  # noqa: N801
    def __init__(self, value):
        self.value = value


class Undefined:
    def __repr__(self):
        return "undefined"


UNDEF = Undefined()


class Scope:
    def __init__(self, parent=None):
        self.vars: dict = {}
        self.parent = parent

    def find(self, name):
        s = self
        while s is not None:
            if name in s.vars:
                return s
            s = s.parent
        return None


def unescape(s: str) -> str:
    return re.sub(
        r"\\(.)",
        lambda m: {"n": "\n", "t": "\t", "\\": "\\", '"': '"', "'": "'", "0": "\0"}.get(m.group(1), m.group(1)),
        s,
    )


class DynInterpreter:
    def __init__(
        self, program: dict, lang: str, stdin: str = "", max_steps: int = MAX_STEPS, interactive: bool = False
    ):
        self.interactive = interactive
        self.program = program
        self.lang = lang
        self.lines = (stdin or "").split("\n")
        if self.lines and self.lines[-1] == "":
            self.lines.pop()
        self.pos = 0
        self.out: list[str] = []
        self.out_len = 0
        self.steps = 0
        self.max_steps = max_steps
        self.funcs: dict = {}
        self.globals = Scope()
        self.depth = 0
        self.line = 0
        self.rand = 12345

    # ── output formatting ──
    def fmt(self, v, top=True) -> str:
        py = self.lang == "py"
        if isinstance(v, bool):
            return ("True" if v else "False") if py else ("true" if v else "false")
        if v is None:
            return "None" if py else "null"
        if v is UNDEF:
            return "undefined"
        if isinstance(v, float):
            if py:
                return repr(v)
            if math.isinf(v):
                return "Infinity" if v > 0 else "-Infinity"
            if math.isnan(v):
                return "NaN"
            return str(int(v)) if v.is_integer() and abs(v) < 1e21 else repr(v)
        if isinstance(v, list):
            if py:
                return "[" + ", ".join(repr(x) if isinstance(x, str) else self.fmt(x, False) for x in v) + "]"
            inner = ", ".join(f"'{x}'" if isinstance(x, str) else self.fmt(x, False) for x in v)
            return f"[ {inner} ]" if v else "[]"
        return str(v)

    def write(self, text: str):
        self.out_len += len(text)
        if self.out_len > MAX_OUTPUT:
            raise RuntimeFault("output_limit", self.line)
        self.out.append(text)

    @property
    def output(self) -> str:
        return "".join(self.out)

    def tick(self):
        self.steps += 1
        if self.steps > self.max_steps:
            raise RuntimeFault("step_limit", self.line)

    # ── running ──
    def run(self) -> int:
        for item in self.program["body"]:
            if item["type"] == "func":
                self.funcs[item["name"]] = item
        self.block(self.program["body"], self.globals)
        return 0

    def block(self, stmts, scope):
        for s in stmts:
            self.exec(s, scope)

    def inner(self, scope):
        return Scope(scope) if self.lang == "js" else scope

    def exec(self, n, scope):
        t = n["type"]
        if "line" in n:
            self.line = n["line"]
        if t in ("func", "comment"):
            if t == "func":
                self.funcs[n["name"]] = n
            return
        self.tick()
        if t == "decl":
            value = self.eval(n["init"], scope) if n.get("init") else (UNDEF if self.lang == "js" else None)
            scope.vars[n["name"]] = value
        elif t == "assign":
            self.assign(n["target"], n["op"], n["value"], scope)
        elif t == "incr":
            cur = self.eval(n["target"], scope)
            self.store(n["target"], self.arith("+" if n["op"] == "++" else "-", cur, 1), scope)
        elif t == "exprstmt":
            self.eval(n["expr"], scope)
        elif t == "print":
            sep = self.eval(n["sep"], scope) if n.get("sep") else " "
            end = self.eval(n["end"], scope) if n.get("end") else "\n"
            self.write(str(sep).join(self.fmt(self.eval(i, scope)) for i in n["items"]) + str(end))
        elif t == "if":
            for b in n["branches"]:
                if self.truthy(self.eval(b["cond"], scope)):
                    self.block(b["body"], self.inner(scope))
                    return
            if n.get("orelse") is not None:
                self.block(n["orelse"], self.inner(scope))
        elif t == "while":
            while self.truthy(self.eval(n["cond"], scope)):
                self.tick()
                if self.loop_body(n["body"], scope):
                    break
        elif t == "dowhile":
            while True:
                self.tick()
                if self.loop_body(n["body"], scope) or not self.truthy(self.eval(n["cond"], scope)):
                    break
        elif t == "for":
            local = Scope(scope)
            if n.get("init"):
                self.exec(n["init"], local)
            while n.get("cond") is None or self.truthy(self.eval(n["cond"], local)):
                self.tick()
                if self.loop_body(n["body"], local):
                    break
                if n.get("update"):
                    self.exec(n["update"], local)
        elif t == "forrange":
            start, stop, step = (self.to_int(self.eval(n[k], scope)) for k in ("start", "stop", "step"))
            if step == 0:
                raise RuntimeFault("range_step_zero", self.line)
            for i in range(start, stop, step):
                self.tick()
                scope.vars[n["name"]] = i
                if self.loop_body(n["body"], scope):
                    break
        elif t == "foreach":
            items = self.eval(n["iter"], scope)
            if not isinstance(items, (list, str)):
                raise RuntimeFault("not_iterable", self.line)
            local = self.inner(scope)
            for x in list(items):
                self.tick()
                local.vars[n["name"]] = x
                if self.loop_body(n["body"], local):
                    break
        elif t == "return":
            raise Return_(self.eval(n["value"], scope) if n.get("value") else (None if self.lang == "py" else UNDEF))
        elif t == "break":
            raise Break_()
        elif t == "continue":
            raise Continue_()
        else:
            raise RuntimeFault("unsupported", self.line, what=t)

    def loop_body(self, body, scope) -> bool:
        """Runs one iteration; True means break."""
        try:
            self.block(body, self.inner(scope))
        except Break_:
            return True
        except Continue_:
            return False
        return False

    def assign(self, target, op, value_node, scope):
        value = self.eval(value_node, scope)
        if op != "=":
            value = self.arith(op[:-1], self.eval(target, scope), value)
        self.store(target, value, scope)

    def store(self, target, value, scope):
        if target["type"] == "var":
            found = scope.find(target["name"])
            if found is None:
                if self.lang == "js":
                    raise RuntimeFault("undeclared", self.line, name=target["name"])
                found = scope
            found.vars[target["name"]] = value
        elif target["type"] == "index":
            obj = self.eval(target["obj"], scope)
            i = self.index_of(obj, self.eval(target["index"], scope))
            if isinstance(obj, str):
                raise RuntimeFault("type_mismatch", self.line, expected="list", got="text")
            obj[i] = value
        else:
            raise RuntimeFault("unsupported", self.line, what="assignment")

    # ── values ──
    def truthy(self, v) -> bool:
        if v is UNDEF or v is None:
            return False
        if isinstance(v, float) and math.isnan(v):
            return False
        if isinstance(v, list) and self.lang == "js":
            return True
        return bool(v)

    def to_int(self, v) -> int:
        if isinstance(v, bool):
            return int(v)
        if isinstance(v, int):
            return v
        if isinstance(v, float) and v.is_integer():
            return int(v)
        raise RuntimeFault("type_mismatch", self.line, expected="int", got=type(v).__name__)

    def index_of(self, obj, i):
        if not isinstance(obj, (list, str)):
            raise RuntimeFault("not_iterable", self.line)
        i = self.to_int(i)
        n = len(obj)
        if self.lang == "py" and -n <= i < 0:
            i += n
        if not 0 <= i < n:
            raise RuntimeFault("out_of_bounds", self.line, index=i, size=n)
        return i

    def arith(self, op, a, b):
        py = self.lang == "py"
        try:
            if op == "+":
                if not py and (isinstance(a, str) or isinstance(b, str)):
                    return (a if isinstance(a, str) else self.fmt(a)) + (b if isinstance(b, str) else self.fmt(b))
                if py and isinstance(a, str) != isinstance(b, str):
                    raise RuntimeFault("type_mismatch", self.line, expected="text", got="number")
                return a + b
            if op == "-":
                return a - b
            if op == "*":
                return a * b
            if op == "/":
                if b == 0:
                    if py:
                        raise RuntimeFault("div_zero", self.line)
                    return math.nan if a == 0 else math.copysign(math.inf, a)
                return a / b
            if op == "//":
                if b == 0:
                    raise RuntimeFault("div_zero", self.line)
                return a // b
            if op == "%":
                if b == 0:
                    if py:
                        raise RuntimeFault("div_zero", self.line)
                    return math.nan
                return (
                    a % b
                    if py
                    else math.fmod(a, b)
                    if isinstance(a, float) or isinstance(b, float)
                    else int(math.fmod(a, b))
                )
            if op == "**":
                return a**b
        except TypeError as err:
            raise RuntimeFault("type_mismatch", self.line, expected="number", got="text") from err
        raise RuntimeFault("unsupported", self.line, what=op)

    def compare(self, op, a, b):
        if not self.lang == "py" and op in ("==", "!="):
            same = (
                a == b and type(a) in (type(b), int, float)
                if not (isinstance(a, (int, float)) and isinstance(b, (int, float)))
                else a == b
            )
            return same if op == "==" else not same
        try:
            return {"==": a == b, "!=": a != b, "<": a < b, "<=": a <= b, ">": a > b, ">=": a >= b}[op]
        except TypeError as err:
            raise RuntimeFault("type_mismatch", self.line, expected="number", got="text") from err

    def eval(self, n, scope):
        t = n["type"]
        if t == "num":
            v = n["value"]
            return float(v) if any(c in v for c in ".eE") and not v.startswith("0x") else int(v, 0)
        if t == "str":
            return unescape(n["value"])
        if t == "char":
            return unescape(n["value"])
        if t == "bool":
            return n["value"]
        if t == "slot":
            raise RuntimeFault("empty_slot", self.line)
        if t == "list":
            return [self.eval(x, scope) for x in n["items"]]
        if t == "var":
            name = n["name"]
            consts = {
                "None": None,
                "null": None,
                "undefined": UNDEF,
                "True": True,
                "False": False,
                "math.pi": math.pi,
                "Math.PI": math.pi,
                "math.e": math.e,
                "Math.E": math.e,
            }
            if name in consts:
                return consts[name]
            found = scope.find(name)
            if found is None:
                raise RuntimeFault("undeclared", self.line, name=name)
            return found.vars[name]
        if t == "bin":
            op = n["op"]
            if op == "&&":
                a = self.eval(n["left"], scope)
                return self.eval(n["right"], scope) if self.truthy(a) else a
            if op == "||":
                a = self.eval(n["left"], scope)
                return a if self.truthy(a) else self.eval(n["right"], scope)
            a, b = self.eval(n["left"], scope), self.eval(n["right"], scope)
            if op in ("==", "!=", "<", "<=", ">", ">="):
                return self.compare(op, a, b)
            return self.arith(op, a, b)
        if t == "un":
            v = self.eval(n["expr"], scope)
            return (not self.truthy(v)) if n["op"] == "!" else -v
        if t == "ternary":
            return self.eval(n["then"] if self.truthy(self.eval(n["cond"], scope)) else n["else"], scope)
        if t == "index":
            obj = self.eval(n["obj"], scope)
            return obj[self.index_of(obj, self.eval(n["index"], scope))]
        if t == "prop":
            obj = self.eval(n["obj"], scope)
            if n["name"] == "length" and isinstance(obj, (list, str)):
                return len(obj)
            raise RuntimeFault("unsupported", self.line, what=n["name"])
        if t == "call":
            return self.call(n, scope)
        if t == "mcall":
            return self.method(
                self.eval(n["obj"], scope), n["name"], [self.eval(a, scope) for a in n["args"]], n, scope
            )
        raise RuntimeFault("unsupported", self.line, what=t)

    # ── calls ──
    def read_line(self):
        if self.pos >= len(self.lines) and self.interactive:
            raise InputNeeded()
        if self.pos >= len(self.lines):
            if self.lang == "js":
                return None
            raise RuntimeFault("input_eof", self.line)
        self.pos += 1
        return self.lines[self.pos - 1]

    def call(self, n, scope):
        name = n["name"]
        if name in self.funcs:
            return self.call_user(self.funcs[name], [self.eval(a, scope) for a in n["args"]], n.get("line", self.line))
        args = [self.eval(a, scope) for a in n["args"]]
        py = self.lang == "py"
        try:
            if py:
                if name == "input":
                    if args:
                        self.write(str(args[0]))
                    return self.read_line()
                if name == "int":
                    v = args[0] if args else 0
                    return int(v.strip()) if isinstance(v, str) else int(v)
                if name == "float":
                    v = args[0] if args else 0.0
                    return float(v.strip()) if isinstance(v, str) else float(v)
                if name == "str":
                    return self.fmt(args[0]) if args else ""
                if name == "bool":
                    return self.truthy(args[0]) if args else False
                if name == "len":
                    return len(args[0])
                if name == "abs":
                    return abs(args[0])
                if name in ("max", "min"):
                    vals = args[0] if len(args) == 1 else args
                    return max(vals) if name == "max" else min(vals)
                if name == "round":
                    return round(args[0], args[1]) if len(args) > 1 else round(args[0])
                if name == "sum":
                    return sum(args[0])
                if name == "sorted":
                    return sorted(args[0])
                if name == "list":
                    return list(args[0]) if args else []
                if name == "range":
                    return list(range(*[self.to_int(a) for a in args]))
                if name == "format":
                    return format(args[0], args[1])
                if name == "__in__":
                    return args[0] in args[1]
                if name.startswith("math."):
                    fn = getattr(math, name[5:], None)
                    if callable(fn) and name[5:] in (
                        "sqrt",
                        "floor",
                        "ceil",
                        "pow",
                        "fabs",
                        "gcd",
                        "factorial",
                        "log",
                        "log10",
                        "sin",
                        "cos",
                        "tan",
                    ):
                        return fn(*args)
            else:
                if name == "prompt":
                    return self.read_line()
                if name in ("Number", "parseFloat"):
                    v = args[0] if args else 0
                    try:
                        f = float(v.strip()) if isinstance(v, str) else float(v)
                    except ValueError:
                        return math.nan
                    return (
                        int(f) if f.is_integer() and name == "Number" and not (isinstance(v, str) and "." in v) else f
                    )
                if name == "parseInt":
                    m = re.match(r"\s*([+-]?\d+)", str(args[0]))
                    return int(m.group(1)) if m else math.nan
                if name == "String":
                    return self.fmt(args[0]) if args else ""
                if name == "Boolean":
                    return self.truthy(args[0])
                if name.startswith("Math."):
                    fn = name[5:]
                    table = {
                        "floor": math.floor,
                        "ceil": math.ceil,
                        "abs": abs,
                        "sqrt": math.sqrt,
                        "pow": math.pow,
                        "trunc": math.trunc,
                        "max": max,
                        "min": min,
                        "round": lambda x: math.floor(x + 0.5),
                    }
                    if fn == "random":
                        self.rand = (self.rand * 1103515245 + 12345) % 2**31
                        return self.rand / 2**31
                    if fn in table:
                        return table[fn](*args)
                if name == "__in__":
                    return args[0] in args[1]
        except (ValueError, TypeError) as err:
            raise RuntimeFault("value_error", self.line, name=name) from err
        except IndexError as err:
            raise RuntimeFault("out_of_bounds", self.line, index=0, size=0) from err
        raise RuntimeFault("undeclared", self.line, name=name)

    def method(self, obj, name, args, n, scope):
        try:
            if isinstance(obj, list):
                if name in ("append", "push"):
                    obj.extend(args)
                    return len(obj) if name == "push" else None
                if name == "pop":
                    if not obj:
                        raise RuntimeFault("out_of_bounds", self.line, index=0, size=0)
                    return obj.pop(self.to_int(args[0])) if args else obj.pop()
                if name == "insert":
                    obj.insert(self.to_int(args[0]), args[1])
                    return None
                if name == "sort":
                    obj.sort(key=(str if self.lang == "js" else None))
                    return obj if self.lang == "js" else None
                if name == "reverse":
                    obj.reverse()
                    return obj if self.lang == "js" else None
                if name == "count":
                    return obj.count(args[0])
                if name in ("index", "indexOf"):
                    return obj.index(args[0]) if args[0] in obj or name == "index" else -1
                if name == "includes":
                    return args[0] in obj
                if name == "join":
                    sep = args[0] if args else ","
                    return sep.join(x if isinstance(x, str) else self.fmt(x) for x in obj)
            if isinstance(obj, str):
                table = {
                    "upper": obj.upper,
                    "toUpperCase": obj.upper,
                    "lower": obj.lower,
                    "toLowerCase": obj.lower,
                    "strip": obj.strip,
                    "trim": obj.strip,
                    "isdigit": obj.isdigit,
                    "isalpha": obj.isalpha,
                }
                if name in table:
                    return table[name]()
                if name == "split":
                    parts = (
                        obj.split(*args)
                        if self.lang == "py"
                        else (obj.split(args[0]) if args and args[0] != "" else list(obj) if args else [obj])
                    )
                    return parts
                if name in ("replace", "replaceAll"):
                    return (
                        obj.replace(args[0], args[1])
                        if (self.lang == "py" or name == "replaceAll")
                        else obj.replace(args[0], args[1], 1)
                    )
                if name in ("startswith", "startsWith"):
                    return obj.startswith(args[0])
                if name in ("endswith", "endsWith"):
                    return obj.endswith(args[0])
                if name in ("count",):
                    return obj.count(args[0])
                if name in ("find", "indexOf"):
                    return obj.find(args[0])
                if name == "includes":
                    return args[0] in obj
                if name == "join":
                    return obj.join(x if isinstance(x, str) else self.fmt(x) for x in args[0])
                if name == "charAt":
                    i = self.to_int(args[0])
                    return obj[i] if 0 <= i < len(obj) else ""
            if isinstance(obj, (int, float)) and not isinstance(obj, bool) and name == "toFixed":
                return f"{obj:.{self.to_int(args[0]) if args else 0}f}"
        except (ValueError, TypeError) as err:
            raise RuntimeFault("value_error", self.line, name=name) from err
        raise RuntimeFault("unsupported", self.line, what=name)

    def call_user(self, fn, values, line):
        self.depth += 1
        if self.depth > MAX_DEPTH:
            raise RuntimeFault("stack_overflow", line, name=fn["name"])
        frame = Scope(self.globals)
        for i, p in enumerate(fn["params"]):
            frame.vars[p["name"]] = values[i] if i < len(values) else (None if self.lang == "py" else UNDEF)
        saved = self.line
        try:
            self.block(fn["body"], frame)
            result = None if self.lang == "py" else UNDEF
        except Return_ as r:
            result = r.value
        finally:
            self.depth -= 1
            self.line = saved
        return result


def execute(program: dict, lang: str, stdin: str, max_steps: int = MAX_STEPS, interactive: bool = False) -> dict:
    import time

    interp = DynInterpreter(program, lang, stdin, max_steps=max_steps, interactive=interactive)
    started = time.perf_counter()
    error = None
    waiting = False
    try:
        interp.run()
    except InputNeeded:
        waiting = True
    except RuntimeFault as fault:
        error = fault.to_dict()
    except (Break_, Continue_):
        error = {"code": "break_outside_loop", "line": interp.line, "params": {}}
    except Return_:
        error = None
    except RecursionError:
        error = {"code": "stack_overflow", "line": interp.line, "params": {}}
    except (ZeroDivisionError, OverflowError, ValueError, TypeError, IndexError, KeyError, AttributeError):
        error = {"code": "runtime_crash", "line": interp.line, "params": {}}
    return {
        "stdout": interp.output,
        "exit_code": 0 if error is None else 1,
        "error": error,
        "waiting": waiting,
        "steps": interp.steps,
        "ms": round((time.perf_counter() - started) * 1000, 1),
    }
