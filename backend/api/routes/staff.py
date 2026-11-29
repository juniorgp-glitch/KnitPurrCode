"""Teacher supervision, incidents (users + admin panel) and reviews."""

from fastapi import APIRouter, Path, Query

from backend.core.security import AdminDep, OptionalUserDep, TeacherDep, UserDep
from backend.schemas.requests import IncidentPatch, IncidentRequest, ReviewRequest, TeacherQuestion
from backend.services import feedback, supervision, teacher_assistant

router = APIRouter()


# ── teacher ──
@router.get("/teacher/online")
def teacher_online(user: TeacherDep) -> dict:
    return supervision.online_now(user)


@router.get("/teacher/classrooms/{course}")
def classroom_overview(user: TeacherDep, course: str = Path(max_length=20)) -> dict:
    return supervision.overview(user, course)


@router.get("/teacher/sessions/{session_id}")
def live_session(user: TeacherDep, session_id: str = Path(max_length=40)) -> dict:
    return supervision.session_detail(user, session_id)


@router.get("/teacher/classrooms/{course}/students/{student}/submissions")
def student_history(
    user: TeacherDep,
    course: str = Path(max_length=20),
    student: str = Path(max_length=40),
    exercise: str | None = Query(default=None, max_length=80),
) -> dict:
    return supervision.student_submissions(user, course, student, exercise)


@router.post("/teacher/classrooms/{course}/assistant")
def teacher_assistant_ask(body: TeacherQuestion, user: TeacherDep, course: str = Path(max_length=20)) -> dict:
    return teacher_assistant.ask(user, course, body.question)


# ── incidents ──
@router.post("/incidents", status_code=201)
def report_incident(body: IncidentRequest, user: UserDep) -> dict:
    return feedback.report(user, body.category, body.description, body.page)


@router.get("/incidents/mine")
def my_incidents(user: UserDep) -> list[dict]:
    return feedback.mine(user)


@router.get("/admin/incidents")
def admin_incidents(
    user: AdminDep,
    status: str | None = Query(default=None, max_length=20),
    category: str | None = Query(default=None, max_length=20),
) -> dict:
    return feedback.admin_list(status, category)


@router.patch("/admin/incidents/{incident_id}")
def admin_update_incident(incident_id: int, body: IncidentPatch, user: AdminDep) -> dict:
    return feedback.admin_update(incident_id, body.status, body.admin_note)


# ── reviews ──
@router.get("/reviews")
def reviews(user: OptionalUserDep) -> dict:
    return feedback.list_reviews(user)


@router.put("/reviews/mine")
def save_review(body: ReviewRequest, user: UserDep) -> dict:
    return feedback.save_review(user, body.rating, body.text)


@router.delete("/reviews/mine", status_code=204)
def delete_review(user: UserDep) -> None:
    feedback.delete_review(user)
