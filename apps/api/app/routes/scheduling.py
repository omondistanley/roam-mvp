from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models.idea import Idea
from ..models.idea_share import IdeaShare
from ..schemas.schedule import ScheduleRequest, ScheduleResponse, BookRequest, BookResponse
from ..services.scheduling import find_slots, find_slots_from_availability, _parse_slot

router = APIRouter(prefix="/schedule", tags=["scheduling"])


def _uid(request: Request) -> str:
    return request.state.user["id"]


def _slots_to_ranges(slots: list) -> list[tuple]:
    """Convert list of {start, end} dicts to list of (datetime, datetime) tuples."""
    out = []
    for s in slots or []:
        parsed = _parse_slot(s) if isinstance(s, dict) else None
        if parsed:
            out.append(parsed)
    return out


@router.post("", response_model=ScheduleResponse)
async def get_schedule(body: ScheduleRequest, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(select(Idea).where(Idea.id == body.idea_id))
    idea = result.scalar_one_or_none()
    if not idea or idea.owner_id != uid:
        raise HTTPException(status_code=404, detail="Idea not found")

    all_free_ranges: list[list[tuple]] = []
    organizer_slots = getattr(idea, "organizer_availability", None) or []
    all_free_ranges.append(_slots_to_ranges(organizer_slots))

    shares_result = await db.execute(select(IdeaShare).where(IdeaShare.idea_id == idea.id))
    for share in shares_result.scalars().all():
        submitted = getattr(share, "submitted_slots", None) or []
        all_free_ranges.append(_slots_to_ranges(submitted))

    if any(r for r in all_free_ranges):
        slots = await find_slots_from_availability(
            all_free_ranges,
            preference=body.preference,
            duration_minutes=body.duration_minutes,
        )
    else:
        slots = await find_slots(
            preference=body.preference,
            duration_minutes=body.duration_minutes,
            invitee_access_tokens=[],
        )

    idea.suggested_times = [s.model_dump() for s in slots]
    await db.commit()

    return ScheduleResponse(slots=slots)


@router.post("/book", response_model=BookResponse)
async def book_slot(body: BookRequest, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(select(Idea).where(Idea.id == body.idea_id))
    idea = result.scalar_one_or_none()
    if not idea or idea.owner_id != uid:
        raise HTTPException(status_code=404, detail="Idea not found")

    from datetime import datetime, timedelta
    from urllib.parse import urlencode

    add_to_cal_link = None
    try:
        dt = datetime.fromisoformat(body.datetime.replace("Z", "+00:00"))
        end_dt = dt + timedelta(minutes=idea.estimated_minutes or 120)
        start_str = dt.strftime("%Y%m%dT%H%M%SZ")
        end_str = end_dt.strftime("%Y%m%dT%H%M%SZ")
        params = urlencode({
            "action": "TEMPLATE",
            "text": idea.title,
            "dates": f"{start_str}/{end_str}",
            "location": idea.location_name or "",
            "details": f"Roam plan — {idea.slug}\n{idea.notes or ''}".strip(),
        })
        add_to_cal_link = f"https://calendar.google.com/calendar/render?{params}"
    except Exception:
        pass

    # Store confirmed slot + calendar link on the idea itself
    slot = {
        "datetime": body.datetime,
        "score": 100,
        "icon": "✅",
        "note": "Confirmed",
        "calendar_link": add_to_cal_link,
    }
    idea.suggested_times = [slot]
    idea.status = "planned"
    idea.confirmed_datetime = body.datetime
    idea.calendar_link = add_to_cal_link

    await db.commit()
    return BookResponse(
        success=True,
        calendar_event_id=None,
        add_to_cal_link=add_to_cal_link,
    )
