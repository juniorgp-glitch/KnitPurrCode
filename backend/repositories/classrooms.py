"""Data access: classrooms and their members."""

from backend.repositories.supabase_client import get_supabase


def by_slug(slug: str) -> dict | None:
    rows = (
        get_supabase()
        .table("classrooms")
        .select("id, slug, name, teacher_id, organization_id, language")
        .eq("slug", slug)
        .limit(1)
        .execute()
        .data
    )
    return rows[0] if rows else None


def member_ids(classroom_id: str) -> list[str]:
    rows = (
        get_supabase().table("classroom_members").select("student_id").eq("classroom_id", classroom_id).execute().data
    )
    return [r["student_id"] for r in rows]


def is_member(classroom_id: str, student_id: str) -> bool:
    rows = (
        get_supabase()
        .table("classroom_members")
        .select("student_id")
        .eq("classroom_id", classroom_id)
        .eq("student_id", student_id)
        .limit(1)
        .execute()
        .data
    )
    return bool(rows)


def for_student(student_id: str) -> list[dict]:
    rows = (
        get_supabase()
        .table("classroom_members")
        .select("classrooms(id, slug, teacher_id, language)")
        .eq("student_id", student_id)
        .execute()
        .data
    )
    return [r["classrooms"] for r in rows if r.get("classrooms")]


def teacher_ids(classroom: dict) -> set[str]:
    """Every teacher assigned to the classroom: its main teacher plus the teachers of its school."""
    rows = (
        get_supabase()
        .table("classroom_teachers")
        .select("teacher_id")
        .eq("classroom_id", classroom["id"])
        .execute()
        .data
    )
    return {classroom["teacher_id"], *(r["teacher_id"] for r in rows)}


def is_teacher(classroom: dict, teacher_id: str) -> bool:
    return classroom["teacher_id"] == teacher_id or teacher_id in teacher_ids(classroom)


def for_teacher(teacher_id: str) -> list[dict]:
    """Classrooms the teacher owns or is assigned to."""
    db = get_supabase()
    assigned = [
        r["classroom_id"]
        for r in db.table("classroom_teachers").select("classroom_id").eq("teacher_id", teacher_id).execute().data
    ]
    owned = db.table("classrooms").select("id, slug, teacher_id, language").eq("teacher_id", teacher_id).execute().data
    extra = [i for i in assigned if i not in {c["id"] for c in owned}]
    if extra:
        owned += db.table("classrooms").select("id, slug, teacher_id, language").in_("id", extra).execute().data
    return owned


def by_id(classroom_id: str | None) -> dict | None:
    if not classroom_id:
        return None
    rows = (
        get_supabase()
        .table("classrooms")
        .select("id, slug, name, teacher_id, organization_id, language")
        .eq("id", classroom_id)
        .limit(1)
        .execute()
        .data
    )
    return rows[0] if rows else None
