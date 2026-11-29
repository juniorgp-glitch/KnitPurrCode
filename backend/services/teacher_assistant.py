"""The teacher's chatbot: answers questions about what the class has done, from real data
(results, submissions, live sessions, MichiCode conversations). Only the classroom's teacher can
ask. It returns structured findings; the browser phrases them in the teacher's language."""

from __future__ import annotations

import re
from collections import Counter

from backend.content import catalog
from backend.core import ratelimit
from backend.core.security import CurrentUser
from backend.repositories import classrooms as classrooms_repo
from backend.repositories import coursework as coursework_repo
from backend.repositories import live as live_repo
from backend.repositories import profiles as profiles_repo
from backend.repositories.supabase_client import get_supabase
from backend.services.integrity import normalise
from backend.services.supervision import _teacher_classroom

KEYWORDS = {
    "stuck": ["atasc", "bloque", "encall", "stuck", "dificultad", "dificultat", "struggl", "ayuda", "ajuda", "help"],
    "errors": ["error", "nudo", "nus", "fallo", "falla", "mistake", "bug", "comun", "frequen", "repet"],
    "michicode": ["michicode", "pista", "hint", "chatbot", "tutor", "trampa", "solucion", "solucio", "cheat", "integr"],
    "progress": [
        "resumen",
        "resum",
        "summary",
        "progreso",
        "progres",
        "progress",
        "como va la clase",
        "how is the class",
        "general",
    ],
    "active": ["ahora", "ara", "now", "conectad", "connectat", "online", "directo", "directe", "live"],
}


def _detect(question: str, names: dict[str, dict], exercises: list) -> tuple[str, dict]:
    text = normalise(question)
    for person in names.values():
        first = normalise(person["full_name"].split(" ")[0])
        if len(first) >= 3 and re.search(rf"\b{re.escape(first)}\b", text):
            return "student", {"student": person}
    stop = {
        "alumnos",
        "alumno",
        "alumnes",
        "students",
        "ejercicio",
        "exercici",
        "exercise",
        "programa",
        "program",
        "michicode",
    }
    for e in exercises:
        words = {w for lang in ("es", "ca", "en") for w in re.findall(r"[a-z]{6,}", normalise(e.title[lang]))} - stop
        if e.slug in text or any(re.search(rf"\b{w}\b", text) for w in words):
            return "exercise", {"exercise": e}
    for intent in ("stuck", "errors", "michicode", "active", "progress"):
        if any(k in text for k in KEYWORDS[intent]):
            return intent, {}
    return "progress", {}


def ask(user: CurrentUser, course: str, question: str) -> dict:
    classroom = _teacher_classroom(user, course)
    ratelimit.enforce(user.id, "tutor")
    ids = classrooms_repo.member_ids(classroom["id"])
    people = {p["id"]: p for p in profiles_repo.by_ids(ids)}
    exercises = catalog.for_course(course)
    results = coursework_repo.results_for(ids, course)
    sessions = live_repo.sessions_in(classroom["id"])
    intent, extra = _detect(question, people, exercises)
    name = lambda sid: people.get(sid, {}).get("full_name", "?")  # noqa: E731

    if intent == "student":
        person = extra["student"]
        mine = {r["exercise_slug"]: r for r in results if r["student_id"] == person["id"]}
        live = [s for s in sessions if s["student_id"] == person["id"]]
        hints = 0
        for s in live:
            hints += sum(1 for m in live_repo.messages(s["id"]) if m["role"] == "tutor" and m["mode"] == "hint")
        return {
            "intent": "student",
            "student": person["full_name"],
            "exercises": [
                {
                    "slug": e.slug,
                    "title": e.title,
                    "level": e.level,
                    "passed": bool(mine.get(e.slug, {}).get("passed")),
                    "attempts": mine.get(e.slug, {}).get("attempts", 0),
                    "firstTry": bool(mine.get(e.slug, {}).get("first_try")),
                }
                for e in exercises
            ],
            "lastActivity": live[0]["updated_at"] if live else None,
            "currentErrors": [d for d in (live[0]["diagnostics"] if live else []) if d.get("severity") == "error"][:3],
            "currentExercise": live[0]["exercise_slug"] if live else None,
            "hints": hints,
        }

    if intent == "exercise":
        e = extra["exercise"]
        rows = [r for r in results if r["exercise_slug"] == e.slug]
        return {
            "intent": "exercise",
            "title": e.title,
            "level": e.level,
            "total": len(ids),
            "passed": sorted(name(r["student_id"]) for r in rows if r["passed"]),
            "trying": sorted(f"{name(r['student_id'])} ({r['attempts']})" for r in rows if not r["passed"]),
            "notStarted": sorted(name(sid) for sid in ids if sid not in {r["student_id"] for r in rows}),
        }

    if intent == "stuck":
        stuck = [
            {
                "student": name(r["student_id"]),
                "title": catalog.get(r["exercise_slug"]).title,
                "attempts": r["attempts"],
            }
            for r in results
            if not r["passed"] and r["attempts"] >= 2 and catalog.get(r["exercise_slug"])
        ]
        erroring = [
            {
                "student": name(s["student_id"]),
                "errors": sum(1 for d in s["diagnostics"] if d.get("severity") == "error"),
            }
            for s in sessions[:30]
            if any(d.get("severity") == "error" for d in s["diagnostics"])
        ]
        return {"intent": "stuck", "stuck": sorted(stuck, key=lambda x: -x["attempts"])[:8], "erroring": erroring[:8]}

    if intent == "errors":
        counter: Counter = Counter()
        who: dict[str, set] = {}
        rows = (
            get_supabase()
            .table("submissions")
            .select("student_id, diagnostics")
            .eq("classroom_id", classroom["id"])
            .order("created_at", desc=True)
            .limit(200)
            .execute()
            .data
        )
        for row in [*rows, *[{"student_id": s["student_id"], "diagnostics": s["diagnostics"]} for s in sessions]]:
            for d in row["diagnostics"] or []:
                if d.get("severity") == "error":
                    counter[d["code"]] += 1
                    who.setdefault(d["code"], set()).add(name(row["student_id"]))
        return {
            "intent": "errors",
            "top": [
                {"code": code, "count": n, "students": sorted(who[code])[:5]} for code, n in counter.most_common(5)
            ],
        }

    if intent == "michicode":
        hints: Counter = Counter()
        for s in sessions[:40]:
            hints[s["student_id"]] += sum(
                1 for m in live_repo.messages(s["id"]) if m["role"] == "tutor" and m["mode"] == "hint"
            )
        flagged = (
            get_supabase()
            .table("incidents")
            .select("reporter_id")
            .eq("category", "integrity")
            .in_("reporter_id", ids or ["-"])
            .execute()
            .data
        )
        flags = Counter(row["reporter_id"] for row in flagged)
        return {
            "intent": "michicode",
            "hints": [{"student": name(sid), "count": n} for sid, n in hints.most_common(6) if n],
            "integrity": [{"student": name(sid), "count": n} for sid, n in flags.most_common(6)],
        }

    if intent == "active":
        from backend.services.supervision import _session_view

        active = [_session_view(s, people) for s in sessions[:20]]
        return {"intent": "active", "sessions": active[:10]}

    per_exercise = [
        {
            "title": e.title,
            "level": e.level,
            "passed": sum(1 for r in results if r["exercise_slug"] == e.slug and r["passed"]),
        }
        for e in exercises
    ]
    return {
        "intent": "progress",
        "students": len(ids),
        "exercises": per_exercise,
        "submittedStudents": len({r["student_id"] for r in results}),
        "activeSessions": len(sessions),
    }
