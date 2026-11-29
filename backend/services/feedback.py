"""Incidents (reported by students/teachers, managed by admins) and public reviews."""

from __future__ import annotations

from backend.core import ratelimit
from backend.core.errors import ApiError
from backend.core.security import CurrentUser
from backend.repositories import feedback as repo
from backend.services import moderation

USER_CATEGORIES = ("bug", "content", "account", "classroom", "abuse", "other")
CATEGORIES = (*USER_CATEGORIES, "integrity")  # integrity: filed automatically by MichiCode
STATUSES = ("open", "in_progress", "resolved", "dismissed")


def _incident_view(row: dict) -> dict:
    return {
        "id": row["id"],
        "reporterName": row["reporter_name"],
        "reporterRole": row["reporter_role"],
        "category": row["category"],
        "description": row["description"],
        "page": row["page"],
        "status": row["status"],
        "adminNote": row["admin_note"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "source": row.get("source", "user"),
    }


def report(user: CurrentUser, category: str, description: str, page: str) -> dict:
    if user.role not in ("student", "teacher"):
        raise ApiError(403, "forbidden")
    if category not in USER_CATEGORIES:
        raise ApiError(422, "invalid_input", fields=["category"])
    description = moderation.check_text(description, "description", 2000)
    if not 10 <= len(description) <= 2000:
        raise ApiError(422, "invalid_input", fields=["description"])
    ratelimit.enforce(user.id, "incident")
    row = repo.add_incident(
        {
            "reporter_id": user.id,
            "reporter_name": user.name or user.email,
            "reporter_role": user.role,
            "category": category,
            "description": description,
            "page": page.strip()[:300],
        }
    )
    return _incident_view(row)


def mine(user: CurrentUser) -> list[dict]:
    return [_incident_view(r) for r in repo.incidents_by(user.id)]


def admin_list(status: str | None, category: str | None) -> dict:
    if status and status not in STATUSES:
        raise ApiError(422, "invalid_input", fields=["status"])
    if category and category not in CATEGORIES:
        raise ApiError(422, "invalid_input", fields=["category"])
    rows = repo.incidents(status, category)
    everything = repo.incidents() if status or category else rows
    counts = {s: sum(1 for r in everything if r["status"] == s) for s in STATUSES}
    return {"incidents": [_incident_view(r) for r in rows], "counts": counts, "total": len(everything)}


def admin_update(incident_id: int, status: str | None, note: str | None) -> dict:
    fields = {}
    if status is not None:
        if status not in STATUSES:
            raise ApiError(422, "invalid_input", fields=["status"])
        fields["status"] = status
    if note is not None:
        fields["admin_note"] = note.strip()[:2000]
    if not fields:
        raise ApiError(422, "invalid_input")
    row = repo.update_incident(incident_id, fields)
    if not row:
        raise ApiError(404, "not_found")
    return _incident_view(row)


# ── reviews ──
def _review_view(row: dict, me: CurrentUser | None) -> dict:
    return {
        "id": row["id"],
        "name": row["author_name"],
        "role": row["author_role"],
        "rating": row["rating"],
        "text": row["text"],
        "demo": row["is_demo"],
        "createdAt": row["created_at"],
        "mine": bool(me and row.get("author_id") == me.id),
    }


def list_reviews(me: CurrentUser | None) -> dict:
    """Every real review is shown (they are never hidden or rotated out)."""
    rows = [r for r in repo.reviews() if not r["is_demo"]]
    average = round(sum(r["rating"] for r in rows) / len(rows), 2) if rows else None
    return {"reviews": [_review_view(r, me) for r in rows], "average": average, "count": len(rows)}


def save_review(user: CurrentUser, rating: int, text: str) -> dict:
    if not 1 <= rating <= 5:
        raise ApiError(422, "invalid_input", fields=["rating"])
    text = moderation.check_text(" ".join(text.split()), "text", 600)
    if not 10 <= len(text) <= 600:
        raise ApiError(422, "invalid_input", fields=["text"])
    ratelimit.enforce(user.id, "review")
    first = (user.name or "").split(" ")[0] or "?"
    initial = (user.name.split(" ")[1][:1] + ".") if len(user.name.split(" ")) > 1 else ""
    row = repo.save_review(
        {
            "author_id": user.id,
            "author_name": f"{first} {initial}".strip(),
            "author_role": user.role,
            "rating": rating,
            "text": text,
            "is_demo": False,
        }
    )
    return _review_view(row, user)


def delete_review(user: CurrentUser) -> None:
    repo.delete_review(user.id)
