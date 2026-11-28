"""Authentication: Supabase Auth access tokens, verified on every request.

The browser sends `Authorization: Bearer <access_token>`. The token is checked with Supabase
Auth (cached briefly) and the profile (role, slug, organization) is loaded with the secret
key. Role and organization can only be changed by the backend, never by the user.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Annotated

from fastapi import Depends, Header

from backend.core.errors import ApiError
from backend.repositories import profiles as profiles_repo
from backend.repositories.supabase_client import get_supabase

_CACHE_SECONDS = 60
_cache: dict[str, tuple[float, str]] = {}


@dataclass
class CurrentUser:
    id: str
    slug: str
    role: str
    name: str
    email: str
    organization_id: str | None
    display_badge: str = "none"
    bio: str = ""
    prefs: dict = field(default_factory=dict)

    @property
    def is_teacher(self) -> bool:
        return self.role == "teacher"

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


def _verify_token(token: str) -> str:
    now = time.monotonic()
    cached = _cache.get(token)
    if cached and cached[0] > now:
        return cached[1]
    try:
        response = get_supabase().auth.get_user(token)
    except Exception as exc:  # invalid, expired or revoked token
        raise ApiError(401, "session_expired") from exc
    user = getattr(response, "user", None)
    if not user:
        raise ApiError(401, "session_expired")
    if len(_cache) > 2000:
        _cache.clear()
    _cache[token] = (now + _CACHE_SECONDS, user.id)
    return user.id


def load_user(user_id: str) -> CurrentUser:
    profile = profiles_repo.get(user_id)
    if not profile:
        raise ApiError(401, "session_expired")
    return CurrentUser(
        id=profile["id"],
        slug=profile.get("slug") or f"u-{profile['id'][:8]}",
        role=profile["role"],
        name=profile.get("full_name") or "",
        email=profile.get("email") or "",
        organization_id=profile.get("organization_id"),
        display_badge=profile.get("display_badge") or "none",
        bio=profile.get("bio") or "",
        prefs=profile.get("prefs") or {},
    )


def get_current_user(authorization: Annotated[str | None, Header()] = None) -> CurrentUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise ApiError(401, "not_authenticated")
    token = authorization[7:].strip()
    if not token or len(token) > 4096:
        raise ApiError(401, "not_authenticated")
    return load_user(_verify_token(token))


def get_optional_user(authorization: Annotated[str | None, Header()] = None) -> CurrentUser | None:
    if not authorization:
        return None
    try:
        return get_current_user(authorization)
    except ApiError:
        return None


UserDep = Annotated[CurrentUser, Depends(get_current_user)]
OptionalUserDep = Annotated[CurrentUser | None, Depends(get_optional_user)]


def require_teacher(user: UserDep) -> CurrentUser:
    if user.role not in ("teacher", "admin"):
        raise ApiError(403, "forbidden")
    return user


def require_admin(user: UserDep) -> CurrentUser:
    if user.role != "admin":
        raise ApiError(403, "forbidden")
    return user


TeacherDep = Annotated[CurrentUser, Depends(require_teacher)]
AdminDep = Annotated[CurrentUser, Depends(require_admin)]
