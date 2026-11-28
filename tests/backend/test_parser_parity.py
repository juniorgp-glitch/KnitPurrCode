"""The browser parser (JS) and the server parser (Python) must build the same tree, and code
regenerated from that tree must compile and run the same. Skipped when Node.js is not installed.
"""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from backend.engine import run_code
from backend.engine.parser import parse_program

FIXTURES = Path(__file__).resolve().parents[1] / "engine_fixtures"
FILES = sorted([*FIXTURES.glob("*.c"), *FIXTURES.glob("*.cpp")])


@pytest.fixture(scope="module")
def js_trees():
    node = shutil.which("node")
    if not node:
        pytest.skip("Node.js not available")
    result = subprocess.run(
        [node, str(FIXTURES / "dump_ast.mjs"), *map(str, FILES)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(result.stdout)


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.name)
def test_same_tree(js_trees, path):
    js = js_trees[str(path)]
    assert "error" not in js, js
    assert parse_program(path.read_text(encoding="utf-8")) == js["ast"]


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.name)
def test_regenerated_code_behaves_the_same(js_trees, path):
    lang = "cpp" if path.suffix == ".cpp" else "c"
    original = run_code(path.read_text(encoding="utf-8"), lang, "4 2\n9\n")
    regenerated = run_code(js_trees[str(path)]["regenerated"], lang, "4 2\n9\n")
    assert original["compile"]["ok"], original["compile"]["diagnostics"]
    assert regenerated["compile"] == original["compile"] or regenerated["compile"]["ok"]
    assert regenerated["run"]["stdout"] == original["run"]["stdout"]
    assert regenerated["run"]["error"] == original["run"]["error"]
