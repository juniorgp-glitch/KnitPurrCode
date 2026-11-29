"""Data access: incidents (admin panel) and public reviews."""

from datetime import UTC, datetime

from backend.repositories.supabase_client import get_supabase

INCIDENT_FIELDS = (
    "id, reporter_name, reporter_role, category, description, page, status, admin_note, source, created_at, updated_at"
)


def add_incident(row: dict) -> dict:
    return get_supabase().table("incidents").insert(row).execute().data[0]


def incidents(status: str | None = None, category: str | None = None, limit: int = 200) -> list[dict]:
    query = get_supabase().table("incidents").select(INCIDENT_FIELDS)
    if status:
        query = query.eq("status", status)
    if category:
        query = query.eq("category", category)
    return query.order("created_at", desc=True).limit(limit).execute().data


def incidents_by(reporter_id: str) -> list[dict]:
    return (
        get_supabase()
        .table("incidents")
        .select(INCIDENT_FIELDS)
        .eq("reporter_id", reporter_id)
        .order("created_at", desc=True)
        .limit(50)
        .execute()
        .data
    )


def update_incident(incident_id: int, fields: dict) -> dict | None:
    fields = {**fields, "updated_at": datetime.now(UTC).isoformat()}
    rows = get_supabase().table("incidents").update(fields).eq("id", incident_id).execute().data
    return rows[0] if rows else None


REVIEW_FIELDS = "id, author_id, author_name, author_role, rating, text, is_demo, created_at"


def reviews(limit: int = 1000) -> list[dict]:
    return (
        get_supabase().table("reviews").select(REVIEW_FIELDS).order("created_at", desc=True).limit(limit).execute().data
    )


def review_by(author_id: str) -> dict | None:
    rows = get_supabase().table("reviews").select(REVIEW_FIELDS).eq("author_id", author_id).limit(1).execute().data
    return rows[0] if rows else None


def save_review(row: dict) -> dict:
    existing = review_by(row["author_id"])
    if existing:
        return get_supabase().table("reviews").update(row).eq("id", existing["id"]).execute().data[0]
    return get_supabase().table("reviews").insert(row).execute().data[0]


def delete_review(author_id: str) -> None:
    get_supabase().table("reviews").delete().eq("author_id", author_id).execute()
