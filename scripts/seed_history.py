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


def main() -> None:
    db = get_supabase()
    nil = db.table("profiles").select("id").eq("slug", "s-nil").execute().data[0]["id"]
    for table in ("submissions", "exercise_results", "live_sessions"):
        db.table(table).delete().eq("student_id", nil).execute()
    client = TestClient(app)
    session = client.post("/api/auth/login", json={"email": "nil.puig@knitpurrcode.com", "password": "Demo1234"}).json()
    headers = {"Authorization": f"Bearer {session['session']['accessToken']}"}
    for slug, versions in VERSIONS.items():
        for code in versions:
            result = client.post(f"/api/exercises/{slug}/submit", headers=headers, json={"code": code}).json()
            print(
                slug,
                "v",
                result["version"],
                "compiles" if result["compile"]["ok"] else "syntax error",
                "passed" if result["passed"] else f"{result['score']}%",
            )
        client.post("/api/live", headers=headers, json={"exercise": slug, "code": versions[-1], "selected": ""})


if __name__ == "__main__":
    main()
