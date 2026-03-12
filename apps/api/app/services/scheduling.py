"""Smart scheduling: manual availability (MVP) + optional Google Calendar FreeBusy."""
import logging
from datetime import datetime, timedelta, timezone, time as dtime
from typing import Optional
import httpx
from ..config import get_settings
from ..schemas.schedule import ScheduleSlot

logger = logging.getLogger(__name__)

SCAN_DAYS = 7
STEP_MINUTES = 30
DAY_START = dtime(7, 0)
DAY_END = dtime(23, 0)


def _parse_slot(s: dict) -> tuple[datetime, datetime] | None:
    try:
        start_s = s.get("start")
        end_s = s.get("end")
        if not start_s or not end_s:
            return None
        start = datetime.fromisoformat(start_s.replace("Z", "+00:00"))
        end = datetime.fromisoformat(end_s.replace("Z", "+00:00"))
        return (start, end)
    except Exception:
        return None


def _interval_intersection(
    a: list[tuple[datetime, datetime]],
    b: list[tuple[datetime, datetime]],
) -> list[tuple[datetime, datetime]]:
    """Intersection of two lists of (start, end) intervals."""
    out: list[tuple[datetime, datetime]] = []
    for (a0, a1) in a:
        for (b0, b1) in b:
            o0 = max(a0, b0)
            o1 = min(a1, b1)
            if o0 < o1:
                out.append((o0, o1))
    return out


async def find_slots_from_availability(
    all_free_ranges: list[list[tuple[datetime, datetime]]],
    preference: str = "any",
    duration_minutes: int = 120,
) -> list[ScheduleSlot]:
    """
    Given a list of free ranges per person (each person has list of (start, end)),
    compute overlapping free times and return scored slots. If all_free_ranges is
    empty or only has empty lists, fall back to preference/recency-only scoring.
    """
    now = datetime.now(timezone.utc)
    time_max = now + timedelta(days=SCAN_DAYS)
    busy_periods: list[tuple[datetime, datetime]] = []

    if all_free_ranges:
        non_empty = [r for r in all_free_ranges if r]
        if non_empty:
            overlap = non_empty[0]
            for r in non_empty[1:]:
                overlap = _interval_intersection(overlap, r)
            # Invert: free intervals become "not busy"; we want slots inside overlap.
            # So we generate candidates inside overlap and score them (no busy_periods).
            candidates: list[tuple[datetime, int]] = []
            for (start, end) in overlap:
                if end <= now or start >= time_max:
                    continue
                current = max(start, now.replace(minute=0, second=0, microsecond=0) + timedelta(hours=1))
                current = current.replace(minute=(current.minute // STEP_MINUTES) * STEP_MINUTES, second=0, microsecond=0)
                while current + timedelta(minutes=duration_minutes) <= end and current < time_max:
                    slot_time = current.time()
                    if DAY_START <= slot_time <= DAY_END:
                        score = _score_slot(current, preference=preference, busy_periods=[])
                        candidates.append((current, score))
                    current += timedelta(minutes=STEP_MINUTES)
            candidates.sort(key=lambda x: x[1], reverse=True)
            top5 = candidates[:5]
            return [
                ScheduleSlot(
                    datetime=dt.isoformat(),
                    score=score,
                    icon=_time_icon(dt),
                    note=f"Everyone free — {'weekend' if dt.weekday() >= 5 else 'weekday'}",
                )
                for dt, score in top5
            ]

    # No availability submitted: use preference/recency only (no busy_periods)
    return await find_slots(
        preference=preference,
        duration_minutes=duration_minutes,
        invitee_access_tokens=[],
    )

SLOT_ICONS = {
    "morning": "☀️",
    "afternoon": "🌤",
    "evening": "🌙",
    "weekend": "🎉",
}


def _time_icon(dt: datetime) -> str:
    hour = dt.hour
    if dt.weekday() >= 5:
        return SLOT_ICONS["weekend"]
    if hour < 12:
        return SLOT_ICONS["morning"]
    if hour < 18:
        return SLOT_ICONS["afternoon"]
    return SLOT_ICONS["evening"]


def _score_slot(
    dt: datetime,
    preference: str,
    busy_periods: list[tuple],
    venue_open: bool = False,
    sweet_spot_start: int = 18,
    sweet_spot_end: int = 21,
) -> int:
    score = 50  # base

    # Weekend preference
    is_weekend = dt.weekday() >= 5
    if preference == "weekend" and is_weekend:
        score += 30
    elif preference == "weekday" and not is_weekend:
        score += 30

    # Recency penalty (nudge towards soonest)
    days_from_now = (dt - datetime.now(timezone.utc)).days
    score -= days_from_now * 3

    # Sweet-spot hours
    if sweet_spot_start <= dt.hour <= sweet_spot_end:
        score += 5

    # All invitees free
    conflict = any(start <= dt < end for start, end in busy_periods)
    if not conflict:
        score += 20

    # Venue open bonus
    if venue_open:
        score += 10

    return score


def _slot_overlaps_busy(slot_datetime: str, duration_minutes: int, busy_periods: list) -> bool:
    """Return True if the slot overlaps any busy period."""
    try:
        start = datetime.fromisoformat(slot_datetime.replace("Z", "+00:00"))
        end = start + timedelta(minutes=duration_minutes)
        for (b_start, b_end) in busy_periods:
            if start < b_end and end > b_start:
                return True
        return False
    except Exception:
        return False


async def _get_freebusy(
    access_tokens: list[str],
    time_min: datetime,
    time_max: datetime,
) -> list[tuple[datetime, datetime]]:
    """Fetch Google Calendar FreeBusy for a list of access tokens."""
    settings = get_settings()
    busy: list[tuple[datetime, datetime]] = []

    for token in access_tokens:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    "https://www.googleapis.com/calendar/v3/freeBusy",
                    headers={"Authorization": f"Bearer {token}"},
                    json={
                        "timeMin": time_min.isoformat(),
                        "timeMax": time_max.isoformat(),
                        "items": [{"id": "primary"}],
                    },
                )
            if resp.status_code == 200:
                data = resp.json()
                for cal_data in data.get("calendars", {}).values():
                    for period in cal_data.get("busy", []):
                        start = datetime.fromisoformat(period["start"].replace("Z", "+00:00"))
                        end = datetime.fromisoformat(period["end"].replace("Z", "+00:00"))
                        busy.append((start, end))
        except Exception as exc:
            logger.warning("FreeBusy fetch failed for token: %s", exc)

    return busy


async def find_slots(
    preference: str = "any",
    duration_minutes: int = 120,
    invitee_access_tokens: list[str] | None = None,
    venue_hours: Optional[dict] = None,
) -> list[ScheduleSlot]:
    now = datetime.now(timezone.utc)
    time_min = now
    time_max = now + timedelta(days=SCAN_DAYS)

    busy_periods = []
    if invitee_access_tokens:
        busy_periods = await _get_freebusy(invitee_access_tokens, time_min, time_max)

    candidates: list[tuple[datetime, int]] = []
    current = now.replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)

    while current < time_max:
        slot_time = current.time()
        if DAY_START <= slot_time <= DAY_END:
            score = _score_slot(
                current,
                preference=preference,
                busy_periods=busy_periods,
            )
            candidates.append((current, score))
        current += timedelta(minutes=STEP_MINUTES)

    # Sort by score desc, take top 5
    candidates.sort(key=lambda x: x[1], reverse=True)
    top5 = candidates[:5]

    return [
        ScheduleSlot(
            datetime=dt.isoformat(),
            score=score,
            icon=_time_icon(dt),
            note=f"Score {score} — {'weekend' if dt.weekday() >= 5 else 'weekday'}",
        )
        for dt, score in top5
    ]
