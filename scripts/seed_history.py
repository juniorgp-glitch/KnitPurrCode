"""Give the demo teacher a real version history to look at: Nil (s-nil, Marta's class "Fundamentos
de C") submits several versions of two challenges through the real API (compiled and graded by the
engine), with a typical path: a syntax error, then a logic mistake, then the right answer.

    uv run python scripts/seed_history.py

Idempotent: removes Nil's previous work first. Rate limits are skipped only inside this script.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

import backend.services.coursework as coursework  # noqa: E402
from backend.content import catalog  # noqa: E402
from backend.main import app  # noqa: E402
from backend.repositories.supabase_client import get_supabase  # noqa: E402

coursework.ratelimit.enforce = lambda *_args, **_kwargs: None

HEAD = "#include <stdio.h>\n\nint main() {\n"
VERSIONS = {
    "pc1-ovillos": [
        HEAD + '    int ovillos, gatos;\n    scanf("%d %d", &ovillos, &gatos)\n'
        '    printf("Cada gato recibe %d ovillos\\n", ovillos / gatos);\n    return 0;\n}\n',
        HEAD + '    int ovillos, gatos;\n    scanf("%d %d", &ovillos, &gatos);\n'
        '    printf("Cada gato recibe %d ovillos\\n", ovillos / gatos);\n'
        '    printf("Sobran %d ovillos\\n", ovillos - gatos);\n    return 0;\n}\n',
        HEAD + '    int ovillos, gatos;\n    scanf("%d %d", &ovillos, &gatos);\n'
        '    printf("Cada gato recibe %d ovillos\\n", ovillos / gatos);\n'
        '    printf("Sobran %d ovillos\\n", ovillos % gatos);\n    return 0;\n}\n',
    ],
    "pc1-temperatura": [
        HEAD + '    double celsius;\n    scanf("%lf", &celsius);\n    double f = celsius * 9 / 5 + 32;\n'
        '    printf("Fahrenheit: %.1f\\n", f);\n    return 0;\n}\n',
        HEAD + '    double celsius;\n    scanf("%f", &celsius);\n    double f = celsius * 9.0 / 5.0 + 32;\n'
        '    double k = celsius + 273.15;\n    printf("Fahrenheit: %.1f\\n", f);\n    printf("Kelvin: %.1f\\n", k);\n'
        "    return 0;\n}\n",
        HEAD + '    double celsius;\n    scanf("%lf", &celsius);\n    double f = celsius * 9.0 / 5.0 + 32;\n'
        '    double k = celsius + 273.15;\n    printf("Fahrenheit: %.1f\\n", f);\n    printf("Kelvin: %.1f\\n", k);\n'
        "    return 0;\n}\n",
    ],
}


def generated_versions(slug: str) -> list[str]:
    """Three typical versions built from the reference solution: a missing semicolon (doesn't
    compile), an output mistake (some tests fail) and the right answer."""
    solution = catalog.get(slug).solution
    lines = solution.split("\n")
    i = next(n for n, line in enumerate(lines) if line.rstrip().endswith(";") and ("printf" in line or "cout" in line))
    broken = lines.copy()
    broken[i] = broken[i].rstrip()[:-1]
    # Output mistake: two stray spaces at the start of the first printed text
    wrong = (
        solution.replace('printf("', 'printf("  ', 1)
        if 'printf("' in solution
        else solution.replace('cout << "', 'cout << "  ', 1)
    )
    return ["\n".join(broken), wrong, solution]


# (student slug, email, challenges): versions come from VERSIONS or are generated
PLAN = [
    ("s-nil", "nil.puig", ["pc1-ovillos", "pc1-temperatura", "pc1-hola"]),
    ("s-julia", "julia.font", ["pc1-ovillos", "pc1-hola"]),
    ("s-eric", "eric.mas", ["pc1-temperatura", "pc1-cambio"]),
    ("s-clara", "clara.bosch", ["pc1-hola", "pc1-reloj"]),
    ("s-marc", "marc.riera", ["pc1-ovillos"]),
    ("s-directo", "alumno.directo", ["viv-ovillos", "viv-temperatura"]),
]


def versions_for(slug: str) -> list[str]:
    base = slug.replace("viv-", "pc1-", 1)
    return VERSIONS.get(base) or generated_versions(slug)


def main() -> None:
    db = get_supabase()
    client = TestClient(app)
    for student, email, slugs in PLAN:
        sid = db.table("profiles").select("id").eq("slug", student).execute().data[0]["id"]
        for table in ("submissions", "exercise_results", "live_sessions"):
            db.table(table).delete().eq("student_id", sid).execute()
        session = client.post(
            "/api/auth/login", json={"email": f"{email}@knitpurrcode.com", "password": "Demo1234"}
        ).json()
        headers = {"Authorization": f"Bearer {session['session']['accessToken']}"}
        for slug in slugs:
            if not catalog.get(slug):
                continue
            for code in versions_for(slug):
                r = client.post(f"/api/exercises/{slug}/submit", headers=headers, json={"code": code}).json()
                state = (
                    "passed"
                    if r.get("passed")
                    else f"{r.get('score')}%"
                    if r.get("compile", {}).get("ok")
                    else "syntax error"
                )
                print(student, slug, "v", r.get("version"), state)


if __name__ == "__main__":
    main()
