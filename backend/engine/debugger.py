"""Debugger: runs a program once with tracing and records, before every statement, the line, the
call stack, the variables of every scope and how much output there was. The browser then steps
through that trace like a real debugger (breakpoints, continue, step over / into / out)."""

from __future__ import annotations

from backend.engine.interpreter import Env, Interpreter, RefVar
from backend.engine.values import CArray, CppStr, RuntimeFault, Var, Vector

MAX_SNAPSHOTS = 3000
MAX_STEPS = 60_000


def _fmt(value, vtype: str = "") -> str:
    if value is None:
        return "?"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, float):
        return f"{value:.6g}"
    if isinstance(value, CppStr):
        return '"' + value.s[:60] + ('…"' if len(value.s) > 60 else '"')
    if isinstance(value, CArray):
        if value.elem == "char":
            try:
                return '"' + value.cstring()[:60] + '"'
            except Exception:  # noqa: BLE001 - an unterminated char array still has to be shown
                pass
        items = ", ".join(_fmt(v) for v in value.items[:12])
        return "{" + items + (", …" if len(value.items) > 12 else "") + "}"
    if isinstance(value, Vector):
        items = ", ".join(_fmt(v) for v in value.items[:12])
        return "[" + items + (", …" if len(value.items) > 12 else "") + "]"
    if vtype == "char" and isinstance(value, int):
        return f"{value} '{chr(value)}'" if 32 <= value < 127 else str(value)
    return str(value)


def _vars(env: Env | None, stop: Env | None) -> list[dict]:
    """Variables visible from env up to (not including) stop, innermost first, no shadowed names."""
    seen, out = set(), []
    while env is not None and env is not stop:
        for name, var in env.vars.items():
            if name in seen:
                continue
            seen.add(name)
            if isinstance(var, RefVar):
                try:
                    value = var.value
                except Exception:  # noqa: BLE001
                    value = None
                out.append({"name": name, "type": f"{var.vtype}&", "value": _fmt(value, var.vtype)})
            elif isinstance(var, Var):
                out.append({"name": name, "type": var.vtype, "value": _fmt(var.value, var.vtype)})
        env = env.parent
    return out


class TracingInterpreter(Interpreter):
    def __init__(self, program: dict, lang: str, stdin: str):
        super().__init__(program, lang, stdin, max_steps=MAX_STEPS)
        self.trace: list[dict] = []
        self.calls: list[dict] = []  # [{"name", "line"}]
        self.truncated = False

    def call_user(self, fn: dict, arg_nodes: list, env: Env, line: int):
        self.calls.append({"name": fn["name"], "line": line})
        try:
            return super().call_user(fn, arg_nodes, env, line)
        finally:
            self.calls.pop()

    def exec(self, node: dict, env: Env) -> None:
        if "line" in node and node.get("type") not in ("comment",):
            snap = {
                "line": node["line"],
                "depth": len(self.calls),
                "stack": [dict(c) for c in self.calls],
                "locals": _vars(env, self.genv),
                "globals": _vars(self.genv, None),
                "out": self.out_len,
            }
            last = self.trace[-1] if self.trace else None
            same = last and all(last[k] == snap[k] for k in ("line", "depth", "locals", "out"))
            if same:
                pass  # e.g. a for header and its initialiser: one pause, not two
            elif len(self.trace) < MAX_SNAPSHOTS:
                self.trace.append(snap)
            else:
                self.truncated = True
        super().exec(node, env)


def debug(program: dict, lang: str, stdin: str) -> dict:
    interp = TracingInterpreter(program, lang, stdin)
    error = None
    exit_code = 0
    try:
        exit_code = interp.run()
    except RuntimeFault as fault:
        error = fault.to_dict()
    except RecursionError:
        error = {"code": "stack_overflow", "line": interp.line, "params": {}}
    except (ZeroDivisionError, OverflowError, ValueError, TypeError, IndexError, KeyError, AttributeError):
        error = {"code": "runtime_crash", "line": interp.line, "params": {}}
    return {
        "trace": interp.trace,
        "output": interp.output,
        "error": error,
        "exitCode": exit_code,
        "truncated": interp.truncated,
    }
