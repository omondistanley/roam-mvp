"""Google Calendar API: create event (e.g. when Roam user accepts RSVP)."""
import logging
from datetime import datetime, timedelta
from typing import Optional
import httpx

from ..config import get_settings

logger = logging.getLogger(__name__)


async def get_access_token(refresh_token: str) -> Optional[str]:
    """Exchange refresh token for access token."""
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        logger.warning("Google OAuth credentials not configured")
        return None
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "refresh_token": refresh_token,
                    "grant_type": "refresh_token",
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            if resp.status_code != 200:
                logger.warning("Google token refresh failed: %s", resp.text)
                return None
            data = resp.json()
            return data.get("access_token")
    except Exception as exc:
        logger.warning("Google token refresh error: %s", exc)
        return None


async def create_calendar_event(
    access_token: str,
    title: str,
    start_datetime: str,
    duration_minutes: int = 120,
    location: Optional[str] = None,
    description: Optional[str] = None,
) -> Optional[str]:
    """Create an event on the user's primary Google Calendar. Returns event id or None."""
    try:
        start_dt = datetime.fromisoformat(start_datetime.replace("Z", "+00:00"))
        end_dt = start_dt + timedelta(minutes=duration_minutes)
        body = {
            "summary": title,
            "start": {"dateTime": start_dt.isoformat(), "timeZone": "UTC"},
            "end": {"dateTime": end_dt.isoformat(), "timeZone": "UTC"},
        }
        if location:
            body["location"] = location
        if description:
            body["description"] = description

        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                headers={"Authorization": f"Bearer {access_token}"},
                json=body,
            )
            if resp.status_code not in (200, 201):
                logger.warning("Google Calendar create event failed: %s", resp.text)
                return None
            data = resp.json()
            return data.get("id")
    except Exception as exc:
        logger.warning("Google Calendar create event error: %s", exc)
        return None


async def create_event_for_roam_user(
    refresh_token: str,
    title: str,
    start_datetime: str,
    duration_minutes: int = 120,
    location: Optional[str] = None,
    description: Optional[str] = None,
) -> bool:
    """Get access token and create event. Returns True if event was created."""
    access_token = await get_access_token(refresh_token)
    if not access_token:
        return False
    event_id = await create_calendar_event(
        access_token,
        title=title,
        start_datetime=start_datetime,
        duration_minutes=duration_minutes,
        location=location,
        description=description,
    )
    return event_id is not None
