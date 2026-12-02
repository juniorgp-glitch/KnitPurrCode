"""Exercises, code runs, graded submissions (version history) and achievements."""

from __future__ import annotations

from datetime import UTC, datetime

from backend.content import catalog
from backend.core import ratelimit
from backend.core.errors import ApiError
from backend.core.security import CurrentUser
from backend.engine import compile_code, debugger, evaluate, run_code
from backend.repositories import classrooms as classrooms_repo
from backend.repositories import coursework as coursework_repo
from backend.repositories import live as live_repo
from backend.repositories import profiles as profiles_repo
from backend.services import rewards

SANDBOX_PREFIX = "project:"


def classroom_access(user: CurrentUser, course_slug: str) -> dict:
    """The classroom if the user teaches it or belongs to it (403 otherwise)."""
    classroom = classrooms_repo.by_slug(course_slug)
    if not classroom:
        raise ApiError(404, "classroom_not_found")
    if user.is_admin or (user.role == "teacher" and classrooms_repo.is_teacher(classroom, user.id)):
        return classroom
    if user.role == "student" and classrooms_repo.is_member(classroom["id"], user.id):
        return classroom
    raise ApiError(403, "classroom_forbidden")


def exercise_access(user: CurrentUser, slug: str):
    exercise = catalog.get(slug)
    if not exercise:
        raise ApiError(404, "exercise_not_found")
    return exercise, classroom_access(user, exercise.course)


def list_course(user: CurrentUser, course_slug: str) -> dict:
    classroom_access(user, course_slug)
    results = {}
    if user.role == "student":
        results = {r["exercise_slug"]: r for r in coursework_repo.results_for([user.id], course_slug)}
    return {
        "course": course_slug,
        "lang": catalog.COURSE_LANG.get(course_slug, "c"),
        "exercises": [
            {**e.summary(), "result": _result_view(results.get(e.slug))} for e in catalog.for_course(course_slug)
        ],
    }


def _result_view(row: dict | None) -> dict | None:
    if not row:
        return None
    return {
        "attempts": row["attempts"],
        "passed": row["passed"],
        "firstTry": row["first_try"],
        "bestScore": row["best_score"],
        "passedAt": row.get("passed_at"),
    }


def get_exercise(user: CurrentUser, slug: str) -> dict:
    exercise, _classroom = exercise_access(user, slug)
    data = exercise.public()
    if user.role == "student":
        session = live_repo.session_for(user.id, slug)
        data["savedCode"] = session["code"] if session and session["code"].strip() else None
        data["result"] = _result_view(coursework_repo.result(user.id, slug))
    return data


def _sandbox_lang(slug: str, lang: str | None) -> str:
    if lang not in ("c", "cpp", "py", "js"):
        raise ApiError(422, "invalid_lang")
    return lang


def run(
    user: CurrentUser, slug: str | None, lang: str | None, code: str, stdin: str, interactive: bool = False
) -> dict:
    ratelimit.enforce(user.id, "run")
    if slug and not slug.startswith(SANDBOX_PREFIX):
        exercise, _ = exercise_access(user, slug)
        lang = exercise.lang
    else:
        lang = _sandbox_lang(slug or "", lang)
    result = run_code(code, lang, stdin, interactive=interactive)
    result["unlocked"] = rewards.on_activity(user, compile_ok=result["compile"]["ok"])
    return result


def debug(user: CurrentUser, slug: str | None, lang: str | None, code: str, stdin: str) -> dict:
    """Run once with tracing for the step-by-step debugger (same access rules and limits as a run)."""
    ratelimit.enforce(user.id, "run")
    if slug and not slug.startswith(SANDBOX_PREFIX):
        exercise, _ = exercise_access(user, slug)
        lang = exercise.lang
    else:
        lang = _sandbox_lang(slug or "", lang)
    compiled = compile_code(code, lang)
    result = {"compile": {"ok": compiled["ok"], "diagnostics": compiled["diagnostics"]}, "debug": None}
    if compiled["ok"]:
        result["debug"] = debugger.debug(compiled["program"], lang, stdin[:5000])
    return result


def submit(user: CurrentUser, slug: str, code: str) -> dict:
    if user.role != "student":
        raise ApiError(403, "students_only")
    exercise, classroom = exercise_access(user, slug)
    ratelimit.enforce(user.id, "submit")
    result = evaluate(code, exercise.lang, exercise.tests, [r.spec() for r in exercise.requirements])
    version = coursework_repo.next_version(user.id, slug)
    coursework_repo.add_submission(
        {
            "student_id": user.id,
            "classroom_id": classroom["id"],
            "exercise_slug": slug,
            "version": version,
            "lang": exercise.lang,
            "code": code,
            "compile_ok": result["compile"]["ok"],
            "diagnostics": result["compile"]["diagnostics"],
            "tests": result["tests"],
            "requirements": result["requirements"],
            "score": result["score"],
            "passed": result["passed"],
        }
    )
    previous = coursework_repo.result(user.id, slug)
    attempts = (previous["attempts"] if previous else 0) + 1
    already = bool(previous and previous["passed"])
    coursework_repo.save_result(
        {
            "student_id": user.id,
            "exercise_slug": slug,
            "course_slug": exercise.course,
            "difficulty": exercise.level,
            "attempts": attempts,
            "passed": already or result["passed"],
            "first_try": bool(previous and previous["first_try"]) or (attempts == 1 and result["passed"]),
            "best_score": max(previous["best_score"] if previous else 0, result["score"]),
            "passed_at": previous["passed_at"]
            if already
            else (datetime.now(UTC).isoformat() if result["passed"] else None),
        }
    )
    live_repo.upsert_session(
        {
            "student_id": user.id,
            "classroom_id": classroom["id"],
            "exercise_slug": slug,
            "lang": exercise.lang,
            "code": code,
            "diagnostics": result["compile"]["diagnostics"],
            "status": "passed" if result["passed"] else ("error" if not result["compile"]["ok"] else "failed"),
        }
    )
    unlocked = check_achievements(user)
    first_try = attempts == 1 and result["passed"]
    unlocked += rewards.on_submission(user, slug, result["passed"], attempts, first_try)
    return {**result, "version": version, "attempts": attempts, "unlocked": unlocked}


def check_achievements(user: CurrentUser) -> list[str]:
    """Unlock recognitions: all Hacker challenges, and every challenge passed first time."""
    courses = [c["slug"] for c in classrooms_repo.for_student(user.id) if c.get("slug") in catalog.COURSE_LANG]
    if not courses:
        return []
    have = set(profiles_repo.achievements([user.id]).get(user.id, []))
    results = {r["exercise_slug"]: r for r in coursework_repo.results_for([user.id])}
    newly = []
    hacker = catalog.hacker_slugs(courses)
    if "hacker" not in have and hacker and all(results.get(s, {}).get("passed") for s in hacker):
        profiles_repo.unlock(user.id, "hacker")
        newly.append("hacker")
    every = catalog.challenge_slugs(courses)
    if "flawless" not in have and every and all(results.get(s, {}).get("first_try") for s in every):
        profiles_repo.unlock(user.id, "flawless")
        newly.append("flawless")
    return newly


def my_progress(user: CurrentUser) -> dict:
    courses = [c["slug"] for c in classrooms_repo.for_student(user.id) if c.get("slug") in catalog.COURSE_LANG]
    results = {r["exercise_slug"]: r for r in coursework_repo.results_for([user.id])}
    hacker = catalog.hacker_slugs(courses)
    every = catalog.challenge_slugs(courses)
    return {
        "achievements": profiles_repo.achievements([user.id]).get(user.id, []),
        "hacker": {"done": sum(1 for s in hacker if results.get(s, {}).get("passed")), "total": len(hacker)},
        "flawless": {
            "done": sum(1 for s in every if results.get(s, {}).get("first_try")),
            "total": len(every),
            "broken": any(results.get(s, {}).get("attempts", 0) > 0 and not results[s]["first_try"] for s in every),
        },
        "results": {slug: _result_view(r) for slug, r in results.items()},
    }


# ── history ──
def _submission_view(row: dict, full: bool = False) -> dict:
    view = {
        "id": row["id"],
        "exercise": row["exercise_slug"],
        "version": row["version"],
        "lang": row["lang"],
        "compileOk": row["compile_ok"],
        "score": row["score"],
        "passed": row["passed"],
        "createdAt": row["created_at"],
    }
    if full:
        view.update(
            {
                "code": row["code"],
                "diagnostics": row["diagnostics"],
                "tests": row["tests"],
                "requirements": row["requirements"],
            }
        )
    return view


def my_submissions(user: CurrentUser, exercise: str | None) -> list[dict]:
    return [_submission_view(r) for r in coursework_repo.submissions(user.id, exercise)]


def submission_detail(user: CurrentUser, submission_id: int) -> dict:
    row = coursework_repo.submission(submission_id)
    if not row:
        raise ApiError(404, "not_found")
    if row["student_id"] != user.id:
        classroom = classrooms_repo.by_id(row.get("classroom_id"))
        if not (user.is_admin or (classroom and classrooms_repo.is_teacher(classroom, user.id))):
            raise ApiError(403, "forbidden")
    return _submission_view(row, full=True)
