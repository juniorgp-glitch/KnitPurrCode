"""Aggregates every route module under the /api prefix."""

from fastapi import APIRouter

from backend.api.routes import accounts, config, health, learning, staff

api_router = APIRouter()
api_router.include_router(health.router, tags=["system"])
api_router.include_router(config.router, tags=["system"])
api_router.include_router(accounts.router, tags=["accounts"])
api_router.include_router(learning.router, tags=["learning"])
api_router.include_router(staff.router, tags=["staff"])
