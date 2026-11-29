"""The debugger trace: lines, call stack depth, variables and output, step by step."""

from backend.engine import compile_code
from backend.engine.debugger import debug

CODE = """#include <stdio.h>

int doble(int x) {
    int r = x * 2;
    return r;
}

int main() {
    int total = 0;
    for (int i = 1; i <= 3; i++) {
        total = total + doble(i);
    }
    printf("%d\\n", total);
    return 0;
}
"""


def run():
    return debug(compile_code(CODE, "c")["program"], "c", "")


def test_trace_follows_calls_and_variables():
    d = run()
    assert d["output"] == "12\n" and d["error"] is None
    inside = [s for s in d["trace"] if s["depth"] == 2]
    assert inside and all(s["stack"][-1]["name"] == "doble" for s in inside)
    assert any(v["name"] == "x" for v in inside[0]["locals"])
    last_main = [s for s in d["trace"] if s["depth"] == 1][-1]
    assert {"name": "total", "type": "int", "value": "12"} in last_main["locals"]


def test_trace_records_output_progress_and_runtime_errors():
    d = run()
    outs = [s["out"] for s in d["trace"]]
    assert outs == sorted(outs) and outs[-1] == 3
    bad = debug(
        compile_code("int main() {\n    int a = 0;\n    int b = 5 / a;\n    return 0;\n}\n", "c")["program"], "c", ""
    )
    assert bad["error"]["code"] == "div_zero" and bad["error"]["line"] == 3
