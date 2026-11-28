from fastapi import APIRouter

from backend.core.config import SettingsDep
from backend.schemas.system import PublicConfig

router = APIRouter()


@router.get("/config", response_model=PublicConfig)
def public_config(settings: SettingsDep) -> PublicConfig:
    """Public, browser-safe configuration so no keys are hard-coded in the frontend.

    Never add secret values here.
    """
    return PublicConfig(
        supabase_url=settings.supabase_url,
        supabase_publishable_key=settings.supabase_publishable_key,
    )
