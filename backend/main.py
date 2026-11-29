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


@app.middleware("http")
async def security_headers(request, call_next):
    """Hardening for every API response (the static pages carry their own CSP meta tag)."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response

# API routes always take priority over frontend files.
app.include_router(api_router, prefix="/api")

# Static frontend (served from Vercel's CDN in production).
# Path is relative to the project root, where the app is started from.
app.frontend("/", directory="frontend")
