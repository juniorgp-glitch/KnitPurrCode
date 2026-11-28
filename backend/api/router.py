"""Aggregates every route module under the /api prefix."""
from fastapi import APIRouter

from backend.api.routes import config, health

api_router = APIRouter()
api_router.include_router(health.router, tags=["system"])
api_router.include_router(config.router, tags=["system"])
