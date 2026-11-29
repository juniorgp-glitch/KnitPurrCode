"""Data access: live editing sessions and MichiCode conversations."""

from datetime import UTC, datetime, timedelta

from backend.repositories.supabase_client import get_supabase

SESSION_FIELDS = (
    "id, student_id, classroom_id, exercise_slug, lang, code, diagnostics, selected, status, last_output, "
    "screen, updated_at"
)


def upsert_session(row: dict) -> dict:
    row = {**row, "updated_at": datetime.now(UTC).isoformat()}
    return get_supabase().table("live_sessions").upsert(row, on_conflict="student_id,exercise_slug").execute().data[0]


def mark_left(session_id: str, seconds_ago: int) -> None:
    """Move the last activity back in time so the session no longer counts as online."""
    when = (datetime.now(UTC) - timedelta(seconds=seconds_ago)).isoformat()
    get_supabase().table("live_sessions").update({"updated_at": when}).eq("id", session_id).execute()


def session(session_id: str) -> dict | None:
    rows = get_supabase().table("live_sessions").select(SESSION_FIELDS).eq("id", session_id).limit(1).execute().data
    return rows[0] if rows else None


def session_for(student_id: str, exercise_slug: str) -> dict | None:
    rows = (
        get_supabase()
        .table("live_sessions")
        .select(SESSION_FIELDS)
        .eq("student_id", student_id)
        .eq("exercise_slug", exercise_slug)
        .limit(1)
        .execute()
        .data
    )
    return rows[0] if rows else None


def sessions_in(classroom_id: str, limit: int = 100) -> list[dict]:
    return (
        get_supabase()
        .table("live_sessions")
        .select(SESSION_FIELDS)
        .eq("classroom_id", classroom_id)
        .order("updated_at", desc=True)
        .limit(limit)
        .execute()
        .data
    )


def add_message(session_id: str, role: str, mode: str, text: str) -> dict:
    return (
        get_supabase()
        .table("tutor_messages")
        .insert({"session_id": session_id, "role": role, "mode": mode, "text": text[:4000]})
        .execute()
        .data[0]
    )


def messages(session_id: str, limit: int = 60) -> list[dict]:
    rows = (
        get_supabase()
        .table("tutor_messages")
        .select("id, role, mode, text, created_at")
        .eq("session_id", session_id)
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
        .data
    )
    return list(reversed(rows))


def hints_given(session_id: str) -> int:
    rows = (
        get_supabase()
        .table("tutor_messages")
        .select("id")
        .eq("session_id", session_id)
        .eq("role", "tutor")
        .eq("mode", "hint")
        .execute()
        .data
    )
    return len(rows)
