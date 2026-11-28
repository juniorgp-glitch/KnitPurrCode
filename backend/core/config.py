"""Typed application settings loaded from environment variables (and `.env` locally)."""

from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "KnitPurrCode"
    app_version: str = "0.1.0"

    # Supabase
    supabase_url: str = ""
    supabase_publishable_key: str = ""  # public, safe for the browser (protected by RLS)
    supabase_secret_key: str = ""  # server only, bypasses RLS

    # OpenAI (in-app AI features only, never for coding assistance)
    openai_api_key: str = ""
    openai_model: str = ""

    @property
    def supabase_enabled(self) -> bool:
        return bool(self.supabase_url and self.supabase_secret_key)

    @property
    def openai_enabled(self) -> bool:
        return bool(self.openai_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()


# Dependency alias for route handlers: `def route(settings: SettingsDep): ...`
SettingsDep = Annotated[Settings, Depends(get_settings)]
