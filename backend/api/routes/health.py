from fastapi import APIRouter

from backend.core.config import SettingsDep
from backend.schemas.system import HealthResponse, ServicesStatus

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health(settings: SettingsDep) -> HealthResponse:
    """Liveness check that also reports which external services are configured."""
    return HealthResponse(
        status="ok",
        version=settings.app_version,
        services=ServicesStatus(supabase=settings.supabase_enabled, openai=settings.openai_enabled),
    )
