from typing import Literal

from pydantic import BaseModel


class ServicesStatus(BaseModel):
    supabase: bool
    openai: bool


class HealthResponse(BaseModel):
    status: Literal["ok"]
    version: str
    services: ServicesStatus


class PublicConfig(BaseModel):
    supabase_url: str
    supabase_publishable_key: str
