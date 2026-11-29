"""Exercises, running code, graded submissions, live sync and MichiCode."""

from fastapi import APIRouter, Path, Query, Request

from backend.core import ratelimit
from backend.core.security import UserDep
from backend.engine import compile_code, run_code
from backend.schemas.requests import (
    IntegrityCheck,
    LiveLeave,
    LivePush,
    ParseRequest,
    RunReport,
    RunRequest,
    SubmitRequest,
    TutorialRun,
    TutorRequest,
)
from backend.services import coursework, supervision, tutor

router = APIRouter()
SlugPath = Path(max_length=80, pattern=r"^[a-z0-9:\-]+$")


@router.get("/courses/{course}/exercises")
def course_exercises(user: UserDep, course: str = Path(max_length=20)) -> dict:
    return coursework.list_course(user, course)


@router.get("/exercises/{slug}")
def exercise(user: UserDep, slug: str = SlugPath) -> dict:
    return coursework.get_exercise(user, slug)


@router.post("/code/run")
def run(body: RunRequest, user: UserDep) -> dict:
    return coursework.run(user, body.exercise, body.lang, body.code, body.stdin, body.interactive)


@router.post("/exercises/{slug}/submit")
def submit(body: SubmitRequest, user: UserDep, slug: str = SlugPath) -> dict:
    return coursework.submit(user, slug, body.code)


@router.post("/live")
def live_push(body: LivePush, user: UserDep) -> dict:
    return supervision.push(user, body.exercise, body.code, body.selected, body.course, body.lang, body.screen)


@router.post("/live/leave")
def live_leave(body: LiveLeave, user: UserDep) -> dict:
    supervision.leave(user, body.exercise)
    return {"ok": True}


@router.post("/live/run")
def live_run(body: RunReport, user: UserDep) -> dict:
    supervision.report_run(user, body.exercise, body.output, body.ok)
    return {"ok": True}


@router.post("/tutor")
def ask_tutor(body: TutorRequest, user: UserDep) -> dict:
    return tutor.ask(
        user, body.exercise, body.mode, body.message, body.locale, body.local_answer, body.code, body.course, body.lang
    )


@router.post("/tutor/integrity")
def tutor_integrity(body: IntegrityCheck, user: UserDep) -> dict:
    return tutor.check_integrity(user, body.course, body.message, body.locale)


@router.get("/tutor/history")
def tutor_history(user: UserDep, exercise: str = Query(max_length=80)) -> list[dict]:
    return tutor.history(user, exercise)


@router.post("/code/parse")
def parse_code(body: ParseRequest, user: UserDep) -> dict:
    """Python / JavaScript code -> blocks (only parsed, never executed here)."""
    ratelimit.enforce(user.id, "live")
    result = compile_code(body.code, body.lang)
    return {"ok": result["ok"], "program": result["program"], "diagnostics": result["diagnostics"]}


@router.post("/code/debug")
def debug(body: RunRequest, user: UserDep) -> dict:
    return coursework.debug(user, body.exercise, body.lang, body.code, body.stdin)


@router.post("/tutorial/run")
def tutorial_run(body: TutorialRun, request: Request) -> dict:
    """The "Run a test" tutorial works without an account: C only, small programs, rate-limited per IP."""
    ip = (
        (request.headers.get("x-forwarded-for") or (request.client.host if request.client else ""))
        .split(",")[0]
        .strip()
    )
    ratelimit.enforce_guest(ip or "unknown", "guest_run")
    return run_code(body.code, "c", body.stdin)
