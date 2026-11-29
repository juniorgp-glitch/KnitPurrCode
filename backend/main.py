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


SECURITY_HEADERS = [
    (b"x-content-type-options", b"nosniff"),
    (b"x-frame-options", b"DENY"),
    (b"referrer-policy", b"strict-origin-when-cross-origin"),
    (b"permissions-policy", b"camera=(), microphone=(), geolocation=()"),
]


class SecurityHeaders:
    """Pure ASGI middleware: adds hardening headers to API responses without wrapping the body
    (the static pages carry their own CSP meta tag)."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith("/api/"):
            return await self.app(scope, receive, send)

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                present = {k.lower() for k, _ in headers}
                headers += [(k, v) for k, v in SECURITY_HEADERS if k not in present]
                if b"cache-control" not in present:
                    headers.append((b"cache-control", b"no-store"))
                message["headers"] = headers
            await send(message)

        return await self.app(scope, receive, send_with_headers)


app.add_middleware(SecurityHeaders)
# API routes always take priority over frontend files.
app.include_router(api_router, prefix="/api")

# Static frontend (served from Vercel's CDN in production).
# Path is relative to the project root, where the app is started from.
app.frontend("/", directory="frontend")
