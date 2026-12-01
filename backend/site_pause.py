"""Whole-site pause (owner's instruction 2026-12-02: stop every feature until told to restart).

ON by default. To resume, set SITE_PAUSED=0 in the backend environment and restart; nothing else changes.

While paused:
  * every /api request is refused with HTTP 503 and a plain message, except the API root (a health probe);
  * requests carrying the cron key header (GitHub Actions, cron-job.org) get a 200 {"paused": true} instead of
    an error, so the schedulers keep succeeding quietly rather than filling the owner's inbox with failures;
  * startup does not start any live feed, stream, runner or poller (see server.on_startup), which also
    returns the memory those used.
Nothing is deleted: data, accounts and settings are untouched. WebSocket routes are not covered by this gate
but have nothing to send because no feed is running.
"""
import os

from fastapi.responses import JSONResponse

MESSAGE = "Sapphire Alpha Capital is being rebuilt. This service is paused and will return when it is ready."
OPEN_PATHS = {"/", "/api", "/api/"}


def paused() -> bool:
    return os.environ.get("SITE_PAUSED", "1").strip().lower() not in ("0", "false", "no", "off")


async def gate(request, call_next):
    if not paused() or request.method == "OPTIONS" or request.url.path in OPEN_PATHS:
        return await call_next(request)
    if request.headers.get("X-Cron-Key"):
        return JSONResponse({"paused": True, "skipped": "site paused"})
    return JSONResponse({"detail": MESSAGE}, status_code=503)
