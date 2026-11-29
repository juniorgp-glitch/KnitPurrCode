"""Achievements, paw-print coins and the cosmetics shop.

Achievements are unlocked on the server when something happens (sign-in, a run, a submission,
a hint...). Each one gives coins; coins are the only currency and are never stored: the balance is
the sum of the rewards of the unlocked achievements minus the prices of what was bought. Bought
cosmetics (name colour / effect, title, avatar frame) are equipped in profiles.cosmetics.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from backend.content import catalog
from backend.core.errors import ApiError
from backend.core.security import CurrentUser
from backend.repositories import coursework as coursework_repo
from backend.repositories import profiles as profiles_repo
from backend.repositories.supabase_client import get_supabase

# key: (group, coins). group orders them in the page: "level" (Easy -> Hacker), "special", "fun"
ACHIEVEMENTS: dict[str, tuple[str, int]] = {
    "level_1": ("level", 10),
    "level_2": ("level", 15),
    "level_3": ("level", 25),
    "level_4": ("level", 40),
    "level_5": ("level", 60),
    "level_6": ("level", 100),
    "hacker": ("special", 150),
    "flawless": ("special", 150),
    "comeback": ("special", 30),
    "five_versions": ("special", 20),
    "polyglot": ("special", 50),
    "first_try": ("special", 25),
    "login": ("fun", 5),
    "tutorial": ("fun", 20),
    "first_run": ("fun", 10),
    "first_knot": ("fun", 5),
    "hint": ("fun", 5),
    "chatty": ("fun", 10),
    "night_owl": ("fun", 15),
    "shopper": ("fun", 5),
}

# item: (slot, price)
SHOP: dict[str, tuple[str, int]] = {
    "name-rose": ("name", 30),
    "name-mint": ("name", 40),
    "name-sky": ("name", 40),
    "name-gold": ("name", 80),
    "name-rainbow": ("name", 150),
    "name-glitch": ("name", 200),
    "title-knitter": ("title", 25),
    "title-keyboard-cat": ("title", 50),
    "title-untangler": ("title", 60),
    "title-legend": ("title", 250),
    "frame-yarn": ("frame", 40),
    "frame-paws": ("frame", 70),
    "frame-crown": ("frame", 180),
}
SLOTS = ("name", "title", "frame")
LOCAL_TZ = timezone(timedelta(hours=1))  # Spain (CET); no tz database needed on the server


def unlocked(user_id: str) -> list[str]:
    return profiles_repo.achievements([user_id]).get(user_id, [])


def grant(user: CurrentUser, *keys: str) -> list[str]:
    """Unlock the given achievements if they are not unlocked yet; returns the new ones."""
    if user.role == "admin":
        return []
    have = set(unlocked(user.id))
    new = [k for k in keys if k in ACHIEVEMENTS and k not in have]
    for key in new:
        profiles_repo.unlock(user.id, key)
    return new


def on_activity(user: CurrentUser, *, compile_ok: bool | None = None) -> list[str]:
    """Called on every run / live compile: first run, first knot, night owl."""
    keys = ["first_run"]
    if compile_ok is False:
        keys.append("first_knot")
    if 0 <= datetime.now(LOCAL_TZ).hour < 6:
        keys.append("night_owl")
    return grant(user, *keys)


def on_submission(user: CurrentUser, slug: str, passed: bool, attempts: int, first_try: bool) -> list[str]:
    """Called after a graded submission: level achievements and special ones."""
    keys: list[str] = []
    exercise = catalog.get(slug)
    if passed and exercise:
        keys.append(f"level_{exercise.level}")
        if first_try:
            keys.append("first_try")
        if attempts >= 3:
            keys.append("comeback")
    if attempts >= 5:
        keys.append("five_versions")
    if passed:
        langs = {
            catalog.get(r["exercise_slug"]).lang
            for r in coursework_repo.results_for([user.id])
            if r["passed"] and catalog.get(r["exercise_slug"])
        }
        if {"c", "cpp"} <= langs:
            keys.append("polyglot")
    return grant(user, *keys)


def on_tutor(user: CurrentUser, mode: str, messages: int) -> list[str]:
    keys = ["hint"] if mode == "hint" else []
    if messages >= 10:
        keys.append("chatty")
    return grant(user, *keys)


def _purchases(user_id: str) -> list[dict]:
    return get_supabase().table("purchases").select("item, price, created_at").eq("user_id", user_id).execute().data


def balance(user_id: str, have: list[str] | None = None, bought: list[dict] | None = None) -> int:
    have = unlocked(user_id) if have is None else have
    bought = _purchases(user_id) if bought is None else bought
    return sum(ACHIEVEMENTS.get(k, ("", 0))[1] for k in have) - sum(p["price"] for p in bought)


def cosmetics(user_id: str) -> dict:
    profile = profiles_repo.get(user_id) or {}
    value = profile.get("cosmetics") or {}
    return {slot: value.get(slot) for slot in SLOTS if value.get(slot)}


def backfill(user: CurrentUser) -> list[str]:
    """Achievements earned before they existed (from saved results and submissions)."""
    results = coursework_repo.results_for([user.id])
    keys: list[str] = []
    langs = set()
    for r in results:
        exercise = catalog.get(r["exercise_slug"])
        if not exercise:
            continue
        if r["passed"]:
            keys.append(f"level_{exercise.level}")
            langs.add(exercise.lang)
            if r.get("first_try"):
                keys.append("first_try")
            if r["attempts"] >= 3:
                keys.append("comeback")
        if r["attempts"] >= 5:
            keys.append("five_versions")
        if r["attempts"] > 0:
            keys.append("first_run")
    if {"c", "cpp"} <= langs:
        keys.append("polyglot")
    return grant(user, *dict.fromkeys(keys))


def overview(user: CurrentUser) -> dict:
    backfill(user)
    have = unlocked(user.id)
    rows = profiles_repo.unlocked_rows(user.id)
    bought = _purchases(user.id)
    owned = {p["item"] for p in bought}
    worn = cosmetics(user.id)
    return {
        "coins": balance(user.id, have, bought),
        "earned": sum(ACHIEVEMENTS.get(k, ("", 0))[1] for k in have),
        "achievements": [
            {"key": key, "group": group, "coins": coins, "unlocked": key in have, "unlockedAt": rows.get(key)}
            for key, (group, coins) in ACHIEVEMENTS.items()
        ],
        "shop": [
            {"item": item, "slot": slot, "price": price, "owned": item in owned, "equipped": worn.get(slot) == item}
            for item, (slot, price) in SHOP.items()
        ],
        "cosmetics": worn,
    }


def buy(user: CurrentUser, item: str) -> dict:
    if item not in SHOP:
        raise ApiError(404, "not_found")
    slot, price = SHOP[item]
    bought = _purchases(user.id)
    if any(p["item"] == item for p in bought):
        raise ApiError(409, "already_owned")
    if balance(user.id, bought=bought) < price:
        raise ApiError(402, "not_enough_coins")
    get_supabase().table("purchases").insert({"user_id": user.id, "item": item, "price": price}).execute()
    grant(user, "shopper")
    equip(user, slot, item)
    return overview(user)


def equip(user: CurrentUser, slot: str, item: str | None) -> dict:
    if slot not in SLOTS:
        raise ApiError(422, "invalid_input", fields=["slot"])
    if item is not None:
        if SHOP.get(item, ("",))[0] != slot or not any(p["item"] == item for p in _purchases(user.id)):
            raise ApiError(403, "not_owned")
    current = cosmetics(user.id)
    if item:
        current[slot] = item
    else:
        current.pop(slot, None)
    get_supabase().table("profiles").update({"cosmetics": current}).eq("id", user.id).execute()
    return overview(user)


def counts_for(user_ids: list[str]) -> dict[str, dict]:
    """Equipped cosmetics of several users (for names shown to classmates and teachers)."""
    if not user_ids:
        return {}
    rows = get_supabase().table("profiles").select("id, cosmetics").in_("id", user_ids).execute().data
    return {
        r["id"]: {s: (r.get("cosmetics") or {}).get(s) for s in SLOTS if (r.get("cosmetics") or {}).get(s)}
        for r in rows
    }
