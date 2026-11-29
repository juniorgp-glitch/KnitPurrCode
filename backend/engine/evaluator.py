"""Compile, run and grade programs.

`evaluate` checks three things, in order: it compiles (syntax + static checks), it behaves
(each test runs with its own stdin and must print exactly the expected output) and it meets the
exercise requirements (e.g. "uses a loop", "defines es_primo(n)") so hard-coded answers fail.
"""

from __future__ import annotations

import time

from backend.engine import dynamic
from backend.engine.checker import check
from backend.engine.cio import InputNeeded
from backend.engine.interpreter import Interpreter
from backend.engine.lexer import LangError
from backend.engine.parser import parse_program
from backend.engine.values import RuntimeFault

MAX_CODE_CHARS = 20_000
MAX_STDIN_CHARS = 5_000
DYNAMIC = ("py", "js")  # Python and JavaScript: dynamic interpreter (backend/engine/dynamic.py)


def compile_code(code: str, lang: str) -> dict:
    """Returns {ok, program, diagnostics}. Never raises for user errors."""
    if len(code or "") > MAX_CODE_CHARS:
        return {
            "ok": False,
            "program": None,
            "diagnostics": [{"severity": "error", "code": "code_too_long", "line": 1, "params": {}}],
        }
    if lang in DYNAMIC:
        try:
            program = dynamic.parse(code, lang)
        except dynamic.DynSyntaxError as err:
            return {
                "ok": False,
                "program": None,
                "diagnostics": [
                    {
                        "severity": "error",
                        "code": "syntax_dynamic",
                        "line": err.line,
                        "params": {"message": err.message[:160]},
                    }
                ],
            }
        except RecursionError:
            return {
                "ok": False,
                "program": None,
                "diagnostics": [{"severity": "error", "code": "too_nested", "line": 1, "params": {}}],
            }
        return {"ok": True, "program": program, "diagnostics": []}
    try:
        program = parse_program(code)
    except LangError as err:
        return {
            "ok": False,
            "program": None,
            "diagnostics": [
                {"severity": "error", "code": f"syntax_{err.code}", "line": err.line, "params": err.params}
            ],
        }
    except RecursionError:
        return {
            "ok": False,
            "program": None,
            "diagnostics": [{"severity": "error", "code": "too_nested", "line": 1, "params": {}}],
        }
    diagnostics = check(program, lang)
    ok = not any(d["severity"] == "error" for d in diagnostics)
    return {"ok": ok, "program": program, "diagnostics": diagnostics}


def execute(program: dict, lang: str, stdin: str, max_steps: int = 300_000, interactive: bool = False) -> dict:
    if lang in DYNAMIC:
        return dynamic.execute(
            program, lang, (stdin or "")[:MAX_STDIN_CHARS], max_steps=max_steps, interactive=interactive
        )
    interp = Interpreter(program, lang, (stdin or "")[:MAX_STDIN_CHARS], max_steps=max_steps)
    interp.input.interactive = interactive
    waiting = False
    started = time.perf_counter()
    error = None
    exit_code = None
    try:
        exit_code = interp.run()
    except InputNeeded:
        waiting = True
    except RuntimeFault as fault:
        error = fault.to_dict()
    except RecursionError:
        error = {"code": "stack_overflow", "line": interp.line, "params": {}}
    except (ZeroDivisionError, OverflowError, ValueError, TypeError, IndexError, KeyError, AttributeError):
        error = {"code": "runtime_crash", "line": interp.line, "params": {}}
    return {
        "stdout": interp.output,
        "exit_code": exit_code,
        "error": error,
        "waiting": waiting,
        "steps": interp.steps,
        "ms": round((time.perf_counter() - started) * 1000, 1),
    }


def run_code(code: str, lang: str, stdin: str = "", interactive: bool = False) -> dict:
    compiled = compile_code(code, lang)
    result = {"compile": {"ok": compiled["ok"], "diagnostics": compiled["diagnostics"]}, "run": None}
    if compiled["ok"]:
        result["run"] = execute(compiled["program"], lang, stdin, interactive=interactive)
    return result


def normalize_output(text: str) -> str:
    lines = (text or "").replace("\r\n", "\n").split("\n")
    lines = [line.rstrip() for line in lines]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


# ── requirements over the AST ──
def _walk(node):
    if isinstance(node, dict):
        yield node
        for value in node.values():
            yield from _walk(value)
    elif isinstance(node, list):
        for item in node:
            yield from _walk(item)


def _calls_in(node) -> set[str]:
    names = set()
    for n in _walk(node):
        if n.get("type") == "call":
            name = n["name"]
            names.add(name[5:] if name.startswith("std::") else name)
        elif n.get("type") in ("printf", "scanf"):
            names.add(n["type"])
    return names


def check_requirement(req: dict, program: dict) -> bool:
    kind = req["kind"]
    nodes = list(_walk(program))
    funcs = {n["name"]: n for n in program["body"] if n.get("type") == "func" and n.get("body") is not None}
    if kind == "uses":
        wanted = req["node"] if isinstance(req["node"], list) else [req["node"]]
        count = sum(1 for n in nodes if n.get("type") in wanted)
        return count >= req.get("min", 1)
    if kind == "loop":
        return any(n.get("type") in ("for", "while", "dowhile", "foreach", "forrange") for n in nodes)
    if kind == "array":
        return any(n.get("type") == "decl" and n.get("array") for n in nodes) or any(
            n.get("type") == "decl" and "vector<" in n.get("vtype", "") for n in nodes
        )
    if kind == "function":
        fn = funcs.get(req["name"])
        if fn is None:
            return False
        if "params" in req and len(fn["params"]) != req["params"]:
            return False
        if "ret" in req and fn["ret"] != req["ret"]:
            return False
        return True
    if kind == "calls":
        return req["name"] in _calls_in(program)
    if kind == "forbids":
        return req["name"] not in _calls_in(program) and not any(n.get("type") == req["name"] for n in nodes)
    if kind == "recursion":
        return any(name in _calls_in(fn["body"]) for name, fn in funcs.items())
    if kind == "include":
        return any(
            n.get("type") == "include" and n["header"].replace(" ", "") == req["header"] for n in program["body"]
        )
    if kind == "operator":
        ops = req["op"] if isinstance(req["op"], list) else [req["op"]]
        return any(
            (n.get("type") == "bin" and n.get("op") in ops)
            or (n.get("type") == "assign" and n.get("op", "")[:-1] in ops)
            for n in nodes
        )
    if kind == "functions":
        return len([f for f in funcs if f != "main"]) >= req.get("min", 1)
    return False


def evaluate(code: str, lang: str, tests: list[dict], requirements: list[dict]) -> dict:
    """Grade a submission. Hidden tests never reveal their input or expected output."""
    compiled = compile_code(code, lang)
    result = {
        "compile": {"ok": compiled["ok"], "diagnostics": compiled["diagnostics"]},
        "tests": [],
        "requirements": [],
        "passed": False,
        "score": 0,
    }
    if not compiled["ok"]:
        return result
    program = compiled["program"]
    passed_tests = 0
    for i, test in enumerate(tests):
        run = execute(program, lang, test.get("stdin", ""))
        ok = run["error"] is None and normalize_output(run["stdout"]) == normalize_output(test["stdout"])
        passed_tests += ok
        entry = {"index": i, "passed": ok, "hidden": bool(test.get("hidden")), "error": run["error"]}
        if not test.get("hidden"):
            entry.update({"stdin": test.get("stdin", ""), "expected": test["stdout"], "got": run["stdout"]})
        result["tests"].append(entry)
    met = 0
    for req in requirements:
        ok = check_requirement(req, program)
        met += ok
        result["requirements"].append({"id": req["id"], "passed": ok})
    total = len(tests) + len(requirements)
    result["score"] = round(100 * (passed_tests + met) / total) if total else 100
    result["passed"] = passed_tests == len(tests) and met == len(requirements)
    return result
