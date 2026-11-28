"""Application entrypoint.

Run locally from the project root:
    uvicorn backend.main:app --reload

On Vercel the entrypoint is declared in pyproject.toml ([tool.vercel]).
"""

from fastapi import FastAPI

from backend.api.router import api_router
from backend.core.config import get_settings
from backend.core.errors import install_error_handlers

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)
install_error_handlers(app)

# API routes always take priority over frontend files.
app.include_router(api_router, prefix="/api")

# Static frontend (served from Vercel's CDN in production).
# Path is relative to the project root, where the app is started from.
app.frontend("/", directory="frontend")
