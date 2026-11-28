"""Server-side Supabase client (uses the secret key, bypasses RLS: keep it in the backend)."""

from functools import lru_cache

from supabase import Client, create_client

from backend.core.config import get_settings


@lru_cache
def get_supabase() -> Client:
    settings = get_settings()
    if not settings.supabase_enabled:
        raise RuntimeError("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.")
    return create_client(settings.supabase_url, settings.supabase_secret_key)
