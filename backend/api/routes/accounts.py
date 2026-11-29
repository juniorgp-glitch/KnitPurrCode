"""Sign-in, registration, profile, achievements and personal history."""

from fastapi import APIRouter, Query

from backend.core.security import UserDep
from backend.schemas.requests import (
    BuyRequest,
    EquipRequest,
    LoginRequest,
    ProfilePatch,
    RefreshRequest,
    RegisterRequest,
)
from backend.services import coursework, rewards, users

router = APIRouter()


@router.post("/auth/login")
def login(body: LoginRequest) -> dict:
    return users.login(body.email, body.password)


@router.post("/auth/refresh")
def refresh(body: RefreshRequest) -> dict:
    return users.refresh(body.refresh_token)


@router.post("/auth/register", status_code=201)
def register(body: RegisterRequest) -> dict:
    return users.register(body.name, body.email, body.password, body.role, body.center_id, body.center_code)


@router.get("/me")
def me(user: UserDep) -> dict:
    return users.public_user(user)


@router.patch("/me")
def update_me(body: ProfilePatch, user: UserDep) -> dict:
    return users.update_me(user, body.name, body.bio, body.display_badge, body.prefs)


@router.get("/me/progress")
def my_progress(user: UserDep) -> dict:
    return coursework.my_progress(user)


@router.get("/me/submissions")
def my_submissions(user: UserDep, exercise: str | None = Query(default=None, max_length=80)) -> list[dict]:
    return coursework.my_submissions(user, exercise)


@router.get("/submissions/{submission_id}")
def submission(submission_id: int, user: UserDep) -> dict:
    return coursework.submission_detail(user, submission_id)


@router.get("/users/badges")
def badges(user: UserDep, slugs: str = Query(max_length=4000)) -> dict:
    return users.badges_for([s for s in slugs.split(",") if s][:200])


# ── achievements, paw coins and the cosmetics shop ──
@router.get("/me/rewards")
def my_rewards(user: UserDep) -> dict:
    return rewards.overview(user)


@router.post("/me/tutorial-complete")
def tutorial_complete(user: UserDep) -> dict:
    return {"unlocked": rewards.grant(user, "tutorial")}


@router.post("/shop/buy")
def shop_buy(body: BuyRequest, user: UserDep) -> dict:
    return rewards.buy(user, body.item)


@router.post("/shop/equip")
def shop_equip(body: EquipRequest, user: UserDep) -> dict:
    return rewards.equip(user, body.slot, body.item)
