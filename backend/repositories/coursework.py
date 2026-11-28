"""Data access: exercise results and submissions (version history)."""

from datetime import UTC, datetime

from backend.repositories.supabase_client import get_supabase


def result(student_id: str, exercise_slug: str) -> dict | None:
    rows = (
        get_supabase()
        .table("exercise_results")
        .select("*")
        .eq("student_id", student_id)
        .eq("exercise_slug", exercise_slug)
        .limit(1)
        .execute()
        .data
    )
    return rows[0] if rows else None


def results_for(student_ids: list[str], course_slug: str | None = None) -> list[dict]:
    if not student_ids:
        return []
    query = get_supabase().table("exercise_results").select("*").in_("student_id", student_ids)
    if course_slug:
        query = query.eq("course_slug", course_slug)
    return query.execute().data


def save_result(row: dict) -> None:
    row = {**row, "updated_at": datetime.now(UTC).isoformat()}
    get_supabase().table("exercise_results").upsert(row, on_conflict="student_id,exercise_slug").execute()


def next_version(student_id: str, exercise_slug: str) -> int:
    rows = (
        get_supabase()
        .table("submissions")
        .select("version")
        .eq("student_id", student_id)
        .eq("exercise_slug", exercise_slug)
        .order("version", desc=True)
        .limit(1)
        .execute()
        .data
    )
    return (rows[0]["version"] + 1) if rows else 1


def add_submission(row: dict) -> dict:
    return get_supabase().table("submissions").insert(row).execute().data[0]


SUMMARY_FIELDS = "id, student_id, exercise_slug, version, lang, compile_ok, score, passed, created_at"


def submissions(student_id: str, exercise_slug: str | None = None, limit: int = 50) -> list[dict]:
    query = get_supabase().table("submissions").select(SUMMARY_FIELDS).eq("student_id", student_id)
    if exercise_slug:
        query = query.eq("exercise_slug", exercise_slug)
    return query.order("created_at", desc=True).limit(limit).execute().data


def submission(submission_id: int) -> dict | None:
    rows = get_supabase().table("submissions").select("*").eq("id", submission_id).limit(1).execute().data
    return rows[0] if rows else None
