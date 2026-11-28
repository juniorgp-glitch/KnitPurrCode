"""Usage limits, counted atomically in Postgres (works across serverless instances)."""

from backend.core.errors import ApiError
from backend.repositories.supabase_client import get_supabase

# bucket: (window seconds, max requests per window)
LIMITS = {
    "run": (60, 30),  # code runs per minute
    "submit": (60, 12),  # graded submissions per minute
    "live": (60, 90),  # live-sync pushes per minute (debounced client side)
    "tutor": (3600, 40),  # MichiCode questions per hour
    "tutor_day": (86400, 150),
    "incident": (3600, 10),
    "review": (86400, 5),
}


def enforce(user_id: str, bucket: str) -> None:
    window, limit = LIMITS[bucket]
    allowed = (
        get_supabase()
        .rpc("bump_usage", {"p_user": user_id, "p_bucket": bucket, "p_window_seconds": window, "p_limit": limit})
        .execute()
        .data
    )
    if allowed is False:
        raise ApiError(429, "rate_limited", bucket=bucket, seconds=window)
