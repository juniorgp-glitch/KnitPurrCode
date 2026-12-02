"""Live sessions (student side) and classroom supervision (teacher side)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from backend.content import catalog
from backend.core import ratelimit
from backend.core.errors import ApiError
from backend.core.security import CurrentUser
from backend.engine import compile_code
from backend.repositories import classrooms as classrooms_repo
from backend.repositories import coursework as coursework_repo
from backend.repositories import live as live_repo
from backend.repositories import profiles as profiles_repo
from backend.repositories.supabase_client import get_supabase
from backend.services import rewards
from backend.services.coursework import SANDBOX_PREFIX, classroom_access, exercise_access
from backend.services.users import effective_badge


def _context(user: CurrentUser, slug: str, course: str | None, lang: str | None) -> tuple[dict, str]:
    if slug.startswith(SANDBOX_PREFIX):
        if not course:
            raise ApiError(422, "invalid_input")
        if lang not in ("c", "cpp", "py", "js"):
            raise ApiError(422, "invalid_lang")
        return classroom_access(user, course), lang
    exercise, classroom = exercise_access(user, slug)
    return classroom, exercise.lang


SCREEN_KEYS = {"view": 10, "tab": 12, "stdin": 2000, "brief": 8, "tutor": 8, "loose": 4, "editing": 8}


def clean_screen(screen: dict | None) -> dict:
    """Only known keys, short strings: the screen mirror can never carry anything else."""
    out = {}
    for key, limit in SCREEN_KEYS.items():
        value = (screen or {}).get(key)
        if isinstance(value, bool | int) and not isinstance(value, str):
            out[key] = value
        elif isinstance(value, str):
            out[key] = value[:limit]
    return out


def push(
    user: CurrentUser,
    slug: str,
    code: str,
    selected: str,
    course: str | None,
    lang: str | None,
    screen: dict | None = None,
) -> dict:
    """Save the student's current code (teacher sees it live) and return compile diagnostics."""
    if user.role != "student":
        raise ApiError(403, "students_only")
    classroom, lang = _context(user, slug, course, lang)
    ratelimit.enforce(user.id, "live")
    diagnostics = compile_code(code, lang)["diagnostics"]
    session = live_repo.upsert_session(
        {
            "student_id": user.id,
            "classroom_id": classroom["id"],
            "exercise_slug": slug,
            "lang": lang,
            "code": code,
            "diagnostics": diagnostics,
            "selected": selected[:200],
            "screen": clean_screen(screen),
            "status": "editing",
        }
    )
    return {"sessionId": session["id"], "diagnostics": diagnostics}


def leave(user: CurrentUser, slug: str) -> None:
    """The student closed the exercise: they stop being "online" right away, not 45 s later.
    Realtime sends the change to the teacher, whose mirror then offers the versions instead."""
    if user.role != "student":
        return
    session = live_repo.session_for(user.id, slug)
    if session:
        live_repo.mark_left(session["id"], ONLINE_SECONDS * 2)


def report_run(user: CurrentUser, slug: str, output: str, ok: bool) -> None:
    session = live_repo.session_for(user.id, slug)
    if session:
        live_repo.upsert_session(
            {
                **{k: session[k] for k in ("student_id", "classroom_id", "exercise_slug", "lang", "code")},
                "status": "running" if ok else "error",
                "last_output": output[:4000],
            }
        )


def _teacher_classroom(user: CurrentUser, course_slug: str) -> dict:
    classroom = classrooms_repo.by_slug(course_slug)
    if not classroom:
        raise ApiError(404, "classroom_not_found")
    if not (user.is_admin or classrooms_repo.is_teacher(classroom, user.id)):
        raise ApiError(403, "classroom_forbidden")
    return classroom


def _session_view(row: dict, people: dict[str, dict]) -> dict:
    person = people.get(row["student_id"], {})
    errors = sum(1 for d in row.get("diagnostics") or [] if d.get("severity") == "error")
    return {
        "id": row["id"],
        "student": person.get("slug"),
        "studentName": person.get("full_name", ""),
        "exercise": row["exercise_slug"],
        "lang": row["lang"],
        "status": row["status"],
        "errors": errors,
        "updatedAt": row["updated_at"],
    }


def overview(user: CurrentUser, course_slug: str) -> dict:
    classroom = _teacher_classroom(user, course_slug)
    ids = classrooms_repo.member_ids(classroom["id"])
    people = {p["id"]: p for p in profiles_repo.by_ids(ids)}
    unlocked = profiles_repo.achievements(ids)
    looks = rewards.counts_for(ids)
    results = coursework_repo.results_for(ids, course_slug)
    exercises = catalog.for_course(course_slug)
    students = []
    for sid, person in people.items():
        mine = {r["exercise_slug"]: r for r in results if r["student_id"] == sid}
        students.append(
            {
                "id": person["slug"],
                "name": person["full_name"],
                "badge": effective_badge(person.get("display_badge") or "none", unlocked.get(sid, [])),
                "cosmetics": looks.get(sid, {}),
                "results": {
                    slug: {"passed": r["passed"], "attempts": r["attempts"], "bestScore": r["best_score"]}
                    for slug, r in mine.items()
                },
            }
        )
    students.sort(key=lambda s: s["name"])
    sessions = [_session_view(s, people) for s in live_repo.sessions_in(classroom["id"])]
    return {
        "classroomId": classroom["id"],
        "course": course_slug,
        "exercises": [e.summary() for e in exercises],
        "students": students,
        "sessions": sessions,
    }


def session_detail(user: CurrentUser, session_id: str) -> dict:
    session = live_repo.session(session_id)
    if not session:
        raise ApiError(404, "not_found")
    if session["student_id"] != user.id:
        rows = classrooms_repo.by_id(session["classroom_id"])
        if not (user.is_admin or (rows and classrooms_repo.is_teacher(rows, user.id))):
            raise ApiError(403, "forbidden")
    person = (profiles_repo.by_ids([session["student_id"]]) or [{}])[0]
    return {
        **_session_view(session, {session["student_id"]: person}),
        "code": session["code"],
        "diagnostics": session["diagnostics"],
        "selected": session["selected"],
        "lastOutput": session["last_output"],
        "screen": session.get("screen") or {},
        "messages": live_repo.messages(session_id),
    }


def student_submissions(user: CurrentUser, course_slug: str, student_slug: str, exercise: str | None) -> dict:
    classroom = _teacher_classroom(user, course_slug)
    people = profiles_repo.by_slugs([student_slug])
    if not people or not classrooms_repo.is_member(classroom["id"], people[0]["id"]):
        raise ApiError(404, "not_found")
    rows = coursework_repo.submissions(people[0]["id"], exercise, limit=100)
    rows = [
        r for r in rows if catalog.get(r["exercise_slug"]) and catalog.get(r["exercise_slug"]).course == course_slug
    ]
    return {
        "student": {"id": student_slug, "name": people[0]["full_name"]},
        "submissions": [
            {
                "id": r["id"],
                "exercise": r["exercise_slug"],
                "version": r["version"],
                "compileOk": r["compile_ok"],
                "score": r["score"],
                "passed": r["passed"],
                "createdAt": r["created_at"],
            }
            for r in rows
        ],
    }


ONLINE_SECONDS = 45  # the student's editor sends a heartbeat every 15 s


def online_now(user: CurrentUser) -> dict:
    """Students working in the editor right now, in every classroom this teacher teaches."""
    classrooms = classrooms_repo.for_teacher(user.id)
    if not classrooms:
        return {"students": []}
    by_id = {c["id"]: c for c in classrooms}
    since = (datetime.now(UTC) - timedelta(seconds=ONLINE_SECONDS)).isoformat()
    rows = (
        get_supabase()
        .table("live_sessions")
        .select("id, student_id, classroom_id, exercise_slug, updated_at")
        .in_("classroom_id", list(by_id))
        .gte("updated_at", since)
        .order("updated_at", desc=True)
        .limit(200)
        .execute()
        .data
    )
    people = {p["id"]: p for p in profiles_repo.by_ids(list({r["student_id"] for r in rows}))}
    seen, students = set(), []
    for r in rows:
        key = (r["student_id"], r["classroom_id"])
        if key in seen or r["student_id"] not in people:
            continue
        seen.add(key)
        exercise = catalog.get(r["exercise_slug"])
        students.append(
            {
                "student": people[r["student_id"]]["slug"],
                "name": people[r["student_id"]]["full_name"],
                "course": by_id[r["classroom_id"]]["slug"],
                "exercise": r["exercise_slug"],
                "exerciseTitle": exercise.title if exercise else None,
                "updatedAt": r["updated_at"],
            }
        )
    return {"students": students}
