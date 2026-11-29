"""Data access: profiles, organizations and achievements."""

from backend.repositories.supabase_client import get_supabase

PROFILE_FIELDS = (
    "id, slug, full_name, email, role, organization_id, display_badge, bio, prefs, cosmetics, created_at, "
    "organizations(code)"
)


def get(user_id: str) -> dict | None:
    rows = get_supabase().table("profiles").select(PROFILE_FIELDS).eq("id", user_id).limit(1).execute().data
    return rows[0] if rows else None


def by_slugs(slugs: list[str]) -> list[dict]:
    if not slugs:
        return []
    return (
        get_supabase()
        .table("profiles")
        .select("id, slug, full_name, role, display_badge")
        .in_("slug", slugs)
        .execute()
        .data
    )


def by_ids(ids: list[str]) -> list[dict]:
    if not ids:
        return []
    return (
        get_supabase()
        .table("profiles")
        .select("id, slug, full_name, role, display_badge")
        .in_("id", ids)
        .execute()
        .data
    )


def update(user_id: str, fields: dict) -> dict | None:
    get_supabase().table("profiles").update(fields).eq("id", user_id).execute()
    return get(user_id)


def organization_by_code(code: str) -> dict | None:
    rows = get_supabase().table("organizations").select("id, name, code").eq("code", code).limit(1).execute().data
    return rows[0] if rows else None


def achievements(user_ids: list[str]) -> dict[str, list[str]]:
    if not user_ids:
        return {}
    rows = get_supabase().table("achievements").select("student_id, key").in_("student_id", user_ids).execute().data
    out: dict[str, list[str]] = {}
    for row in rows:
        out.setdefault(row["student_id"], []).append(row["key"])
    return out


def unlock(user_id: str, key: str) -> None:
    get_supabase().table("achievements").upsert(
        {"student_id": user_id, "key": key}, on_conflict="student_id,key", ignore_duplicates=True
    ).execute()


def unlocked_rows(user_id: str) -> dict[str, str]:
    """key -> unlocked_at for one user."""
    rows = get_supabase().table("achievements").select("key, unlocked_at").eq("student_id", user_id).execute().data
    return {r["key"]: r["unlocked_at"] for r in rows}
