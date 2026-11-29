"""Public user view, sign-in, registration and profile settings."""

from __future__ import annotations

import re

from supabase import ClientOptions, create_client

from backend.core.config import get_settings
from backend.core.errors import ApiError
from backend.core.security import CurrentUser, load_user
from backend.repositories import profiles as profiles_repo
from backend.repositories.supabase_client import get_supabase
from backend.services import moderation

EMAIL_DOMAIN = "knitpurrcode.com"
BADGES = ("none", "hacker", "flawless", "alternate")


def center_slug(code: str | None) -> str | None:
    return f"c-{code[:4].lower()}" if code else None


def public_user(user: CurrentUser, achievements: list[str] | None = None) -> dict:
    profile = profiles_repo.get(user.id) or {}
    org = profile.get("organizations") or {}
    unlocked = achievements if achievements is not None else profiles_repo.achievements([user.id]).get(user.id, [])
    return {
        "id": user.slug,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "centerId": center_slug(org.get("code")),
        "bio": user.bio,
        "joinedAt": profile.get("created_at"),
        "displayBadge": effective_badge(user.display_badge, unlocked),
        "achievements": sorted(unlocked),
        "cosmetics": {
            k: v for k, v in (profile.get("cosmetics") or {}).items() if k in ("name", "title", "frame") and v
        },
        "prefs": user.prefs,
    }


def effective_badge(choice: str, unlocked: list[str]) -> str:
    if choice == "alternate":
        return (
            "alternate" if {"hacker", "flawless"} <= set(unlocked) else (unlocked[0] if len(unlocked) == 1 else "none")
        )
    return choice if choice in unlocked else "none"


def _anon_client():
    settings = get_settings()
    return create_client(
        settings.supabase_url,
        settings.supabase_publishable_key,
        options=ClientOptions(auto_refresh_token=False, persist_session=False),
    )


def _session_payload(session) -> dict:
    return {"accessToken": session.access_token, "refreshToken": session.refresh_token, "expiresAt": session.expires_at}


def login(email: str, password: str) -> dict:
    try:
        response = _anon_client().auth.sign_in_with_password({"email": email.strip().lower(), "password": password})
    except Exception as exc:
        raise ApiError(401, "invalid_credentials") from exc
    if not response.session or not response.user:
        raise ApiError(401, "invalid_credentials")
    user = load_user(response.user.id)
    from backend.services import rewards  # local import: rewards imports this module's dependencies

    rewards.grant(user, "login")
    return {"session": _session_payload(response.session), "user": public_user(user)}


def refresh(refresh_token: str) -> dict:
    try:
        response = _anon_client().auth.refresh_session(refresh_token)
    except Exception as exc:
        raise ApiError(401, "session_expired") from exc
    if not response.session or not response.user:
        raise ApiError(401, "session_expired")
    return {"session": _session_payload(response.session), "user": public_user(load_user(response.user.id))}


NAME_RE = re.compile(r"^[^\W\d_][\w' .·-]+$", re.UNICODE)


def register(name: str, email: str, password: str, role: str, center_id: str, center_code: str) -> dict:
    email = email.strip().lower()
    name = " ".join(name.split())
    code = center_code.strip().upper()
    if not email.endswith(f"@{EMAIL_DOMAIN}"):
        raise ApiError(422, "email_domain")
    name = moderation.check_name(name)
    if len(name) < 3 or len(name.split()) < 2 or not NAME_RE.match(name):
        raise ApiError(422, "invalid_name")
    if len(password) < 8 or not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ApiError(422, "weak_password")
    if role not in ("student", "teacher"):
        raise ApiError(422, "invalid_role")
    org = profiles_repo.organization_by_code(code) if re.fullmatch(r"[A-Z]{4}-\d{4}", code) else None
    if not org:
        raise ApiError(422, "center_not_found")
    if center_slug(org["code"]) != center_id:
        raise ApiError(422, "center_code_mismatch")
    admin = get_supabase().auth.admin
    try:
        created = admin.create_user(
            {"email": email, "password": password, "email_confirm": True, "user_metadata": {"full_name": name}}
        )
    except Exception as exc:
        message = str(exc).lower()
        if "already" in message or "exists" in message or "registered" in message:
            raise ApiError(409, "email_taken") from exc
        raise ApiError(400, "register_failed") from exc
    user_id = created.user.id
    profiles_repo.update(
        user_id,
        {"full_name": name, "email": email, "role": role, "organization_id": org["id"], "slug": f"u-{user_id[:8]}"},
    )
    return login(email, password)


def update_me(user: CurrentUser, name: str | None, bio: str | None, badge: str | None, prefs: dict | None) -> dict:
    fields: dict = {}
    if name is not None:
        name = " ".join(name.split())
        name = moderation.check_name(name)
        if len(name) < 3 or len(name) > 80 or not NAME_RE.match(name):
            raise ApiError(422, "invalid_name")
        fields["full_name"] = name
    if bio is not None:
        fields["bio"] = moderation.check_text(bio, "bio", 300)
    if badge is not None:
        unlocked = profiles_repo.achievements([user.id]).get(user.id, [])
        allowed = {"none", *unlocked} | ({"alternate"} if {"hacker", "flawless"} <= set(unlocked) else set())
        if badge not in allowed:
            raise ApiError(403, "badge_locked")
        fields["display_badge"] = badge
    if prefs is not None:
        clean = {k: bool(v) for k, v in prefs.items() if k in ("tutorContext", "tutorAuto")}
        fields["prefs"] = {**user.prefs, **clean}
    if fields:
        profiles_repo.update(user.id, fields)
    return public_user(load_user(user.id))


def badges_for(slugs: list[str]) -> dict[str, str]:
    rows = profiles_repo.by_slugs(slugs[:200])
    unlocked = profiles_repo.achievements([r["id"] for r in rows])
    return {r["slug"]: effective_badge(r.get("display_badge") or "none", unlocked.get(r["id"], [])) for r in rows}
