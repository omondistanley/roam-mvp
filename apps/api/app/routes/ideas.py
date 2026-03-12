import uuid
import random
import string
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from ..database import get_db
from ..models.idea import Idea
from ..models.idea_share import IdeaShare
from ..models.ml_extraction import MLExtraction
from ..models.user import User
from ..schemas.idea import (
    IdeaOut,
    IdeaCreate,
    IdeaUpdate,
    MLExtractionOut,
    CommandRequest,
    CommandResponse,
    IdeaShareOut,
    ShareUserOut,
)
from ..schemas.schedule import ScheduleSlot, AvailabilityRequest
from ..services import groq_parse, groq_classify, groq_command, google_places
from ..services.scheduling import (
    find_slots,
    find_slots_from_availability,
    _parse_slot,
    _get_freebusy,
    _slot_overlaps_busy,
)
from ..services.google_calendar import get_access_token

router = APIRouter(prefix="/ideas", tags=["ideas"])

MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']


class RSVPBody(BaseModel):
    rsvp_status: str


class AssignTaskBody(BaseModel):
    user_id: str
    task: str


class ConfirmScheduleBody(BaseModel):
    datetime: str


class ConfirmScheduleResponse(BaseModel):
    calendar_event_id: str | None = None
    add_to_cal_link: str | None = None


def _uid(request: Request) -> str:
    return request.state.user["id"]


def _generate_slug(title: str) -> str:
    d = datetime.now()
    mon = MONTHS[d.month - 1]
    dd = str(d.day).zfill(2)
    kebab = ''.join(c if c.isalnum() else '-' for c in title.lower()).strip('-')[:30]
    rand = ''.join(random.choices(string.ascii_lowercase + string.digits, k=4))
    return f"{kebab}-{mon}{dd}-{rand}"


async def _build_idea_out(idea: Idea, db: AsyncSession) -> IdeaOut:
    ml_result = await db.execute(select(MLExtraction).where(MLExtraction.idea_id == idea.id))
    ml = ml_result.scalar_one_or_none()
    shares = await _list_shares_for_idea(idea.id, db)
    data = IdeaOut.model_validate(idea)
    if ml:
        data.ai_data = MLExtractionOut.model_validate(ml)
    data.shares = shares
    return data


@router.get("", response_model=list[IdeaOut])
async def list_ideas(request: Request, status: str | None = None, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    # Ideas owned by user OR shared with user
    share_result = await db.execute(select(IdeaShare.idea_id).where(IdeaShare.user_id == uid))
    shared_ids = [r[0] for r in share_result.all()]

    query = select(Idea).where(or_(Idea.owner_id == uid, Idea.id.in_(shared_ids)))
    if status:
        query = query.where(Idea.status == status)

    result = await db.execute(query.order_by(Idea.created_at.desc()))
    ideas = result.scalars().all()
    return [await _build_idea_out(i, db) for i in ideas]


@router.post("", response_model=IdeaOut, status_code=201)
async def create_idea(
    body: IdeaCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)

    title = body.title or "New Plan"
    ai_enriched = False
    ml_data = None
    lat = lng = place_id = location_name = None
    tags: list[str] = []
    invitees: list[dict] = []
    estimated_minutes = None

    suggested_times: list[dict] = []
    specific_datetime: str | None = None

    if body.raw_text:
        try:
            parsed = await groq_parse.parse_idea(body.raw_text)
            title = parsed.refined_title or title
            estimated_minutes = parsed.estimated_minutes
            invitees = [{"identifier": inv} for inv in parsed.invitees]
            specific_datetime = parsed.specific_datetime

            ml_result = await groq_classify.classify_idea(body.raw_text, parsed)
            tags = ml_result.suggested_tags[:5]
            ml_data = ml_result

            if parsed.search_query:
                place = await google_places.search_place(parsed.search_query)
                if place:
                    lat = place.lat
                    lng = place.lng
                    place_id = place.place_id
                    location_name = place.name
                    # Merge real coordinates back into ml_data location_suggestion
                    if ml_data:
                        ml_data.location_suggestion = {
                            "name": place.name,
                            "address": place.address,
                            "lat": place.lat,
                            "lng": place.lng,
                            "place_id": place.place_id,
                        }

            # Build suggested_times: if Groq extracted a specific datetime, use it as #1 slot;
            # then fill remaining slots from scoring algorithm
            auto_slots = await find_slots(preference="any", duration_minutes=estimated_minutes or 120)
            slot_dicts = [s.model_dump() for s in auto_slots]

            if specific_datetime:
                try:
                    dt = datetime.fromisoformat(specific_datetime.replace("Z", "+00:00"))
                    end_dt = dt + timedelta(minutes=estimated_minutes or 120)
                    cal_params = urlencode({
                        "action": "TEMPLATE",
                        "text": title,
                        "dates": f"{dt.strftime('%Y%m%dT%H%M%SZ')}/{end_dt.strftime('%Y%m%dT%H%M%SZ')}",
                        "location": location_name or "",
                        "details": body.raw_text or "",
                    })
                    explicit_slot = {
                        "datetime": specific_datetime,
                        "score": 100,
                        "icon": "📅",
                        "note": "As requested",
                        "calendar_link": f"https://calendar.google.com/calendar/render?{cal_params}",
                    }
                    suggested_times = [explicit_slot] + slot_dicts[:4]
                except Exception:
                    suggested_times = slot_dicts
            else:
                # Attach calendar_link to each auto-generated slot
                enriched = []
                for s in auto_slots:
                    try:
                        dt = datetime.fromisoformat(s.datetime.replace("Z", "+00:00"))
                        end_dt = dt + timedelta(minutes=estimated_minutes or 120)
                        cal_params = urlencode({
                            "action": "TEMPLATE",
                            "text": title,
                            "dates": f"{dt.strftime('%Y%m%dT%H%M%SZ')}/{end_dt.strftime('%Y%m%dT%H%M%SZ')}",
                            "location": location_name or "",
                        })
                        enriched.append({
                            **s.model_dump(),
                            "calendar_link": f"https://calendar.google.com/calendar/render?{cal_params}",
                        })
                    except Exception:
                        enriched.append(s.model_dump())
                suggested_times = enriched

            ai_enriched = True
        except Exception as exc:
            # Graceful degradation — save without AI
            import logging
            logging.getLogger(__name__).warning("AI pipeline failed: %s", exc)

    slug = _generate_slug(title)
    idea = Idea(
        id=str(uuid.uuid4()),
        owner_id=uid,
        title=title,
        notes=body.notes,
        plan_type=body.plan_type,
        reel_url=body.reel_url,
        bucket_id=body.bucket_id,
        slug=slug,
        ai_enriched=ai_enriched,
        lat=lat,
        lng=lng,
        place_id=place_id,
        location_name=location_name,
        tags=tags,
        invitees=invitees,
        estimated_minutes=estimated_minutes,
        suggested_times=suggested_times,
    )
    db.add(idea)

    # Add organizer share record
    share = IdeaShare(
        id=str(uuid.uuid4()),
        idea_id=idea.id,
        user_id=uid,
        role="organizer",
        rsvp_status="accepted",
    )
    db.add(share)
    await db.flush()

    if ml_data:
        ml_row = MLExtraction(
            id=str(uuid.uuid4()),
            idea_id=idea.id,
            activity_type=ml_data.activity_type,
            effort_level=ml_data.effort_level,
            context=ml_data.context,
            constraints=ml_data.constraints,
            location_suggestion=ml_data.location_suggestion,
            suggested_tags=ml_data.suggested_tags,
            confidence=ml_data.confidence,
            raw_model_output={},
            model_name="llama-3.3-70b-versatile",
        )
        db.add(ml_row)

    await db.commit()
    await db.refresh(idea)
    return await _build_idea_out(idea, db)


@router.get("/{idea_id}/shares", response_model=list[IdeaShareOut])
async def list_idea_shares(idea_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_view_access(idea, uid, db)
    return await _list_shares_for_idea(idea_id, db)


@router.get("/{idea_id}", response_model=IdeaOut)
async def get_idea(idea_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_view_access(idea, uid, db)
    return await _build_idea_out(idea, db)


@router.patch("/{idea_id}", response_model=IdeaOut)
async def update_idea(idea_id: str, body: IdeaUpdate, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_edit_access(idea, uid, db)

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(idea, field, value)

    await db.commit()
    await db.refresh(idea)
    return await _build_idea_out(idea, db)


@router.delete("/{idea_id}", status_code=204)
async def delete_idea(idea_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    if idea.owner_id != uid:
        raise HTTPException(status_code=403, detail="Only owner can delete")

    # Soft delete
    idea.status = "cancelled"
    await db.commit()


@router.post("/{idea_id}/command", response_model=CommandResponse)
async def run_command(
    idea_id: str,
    body: CommandRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    result = await db.execute(select(Idea).where(Idea.id == idea_id))
    idea = result.scalar_one_or_none()
    if not idea:
        raise HTTPException(status_code=404, detail="Idea not found")

    plan_context = {
        "title": idea.title,
        "status": idea.status,
        "plan_type": idea.plan_type,
        "suggested_times": idea.suggested_times[:1] if idea.suggested_times else [],
        "invitees": idea.invitees,
    }

    action = await groq_command.parse_command(body.text, plan_context)

    # Apply action
    if action.action == "update_time" and action.new_time:
        existing = list(idea.suggested_times) if idea.suggested_times else []
        new_slot = {"datetime": action.new_time, "score": 100, "icon": "✏️", "note": "Manually set"}
        idea.suggested_times = [new_slot] + existing
        idea.status = "planned"
    elif action.action == "update_status" and action.status:
        idea.status = action.status
    elif action.action == "cancel_plan":
        idea.status = "cancelled"
    elif action.action == "update_notes" and action.notes:
        idea.notes = action.notes

    await db.commit()
    await db.refresh(idea)

    return CommandResponse(
        action=action.action,
        params=action.model_dump(exclude_none=True),
        updated_idea=await _build_idea_out(idea, db),
        message=action.message,
    )


def _slots_to_ranges(slots: list) -> list:
    out = []
    for s in slots or []:
        parsed = _parse_slot(s) if isinstance(s, dict) else None
        if parsed:
            out.append(parsed)
    return out


@router.get("/{idea_id}/schedule/slots", response_model=list[ScheduleSlot])
async def get_idea_schedule_slots(
    idea_id: str,
    request: Request,
    preference: str = "any",
    duration_minutes: int = 120,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_view_access(idea, uid, db)

    all_free_ranges = []
    all_free_ranges.append(_slots_to_ranges(getattr(idea, "organizer_availability", None) or []))
    shares_result = await db.execute(select(IdeaShare).where(IdeaShare.idea_id == idea_id))
    shares_list = shares_result.scalars().all()
    for share in shares_list:
        all_free_ranges.append(_slots_to_ranges(getattr(share, "submitted_slots", None) or []))

    # Hybrid: collect Google Calendar access tokens for owner + invitees
    access_tokens = []
    owner_result = await db.execute(select(User).where(User.id == idea.owner_id))
    owner = owner_result.scalar_one_or_none()
    if owner and getattr(owner, "google_calendar_refresh_token", None):
        tok = await get_access_token(owner.google_calendar_refresh_token)
        if tok:
            access_tokens.append(tok)
    for share in shares_list:
        if share.user_id:
            u_result = await db.execute(select(User).where(User.id == share.user_id))
            u = u_result.scalar_one_or_none()
            if u and getattr(u, "google_calendar_refresh_token", None):
                tok = await get_access_token(u.google_calendar_refresh_token)
                if tok:
                    access_tokens.append(tok)

    now = datetime.now(timezone.utc)
    time_max = now + timedelta(days=7)
    busy_periods = await _get_freebusy(access_tokens, now, time_max) if access_tokens else []

    if any(r for r in all_free_ranges):
        slots = await find_slots_from_availability(
            all_free_ranges, preference=preference, duration_minutes=duration_minutes
        )
        # Filter out slots that conflict with Google Calendar busy times
        if busy_periods:
            slots = [s for s in slots if not _slot_overlaps_busy(s.datetime, duration_minutes, busy_periods)]
    else:
        slots = await find_slots(
            preference=preference,
            duration_minutes=duration_minutes,
            invitee_access_tokens=access_tokens,
        )
    idea.suggested_times = [s.model_dump() for s in slots]
    await db.commit()
    return slots


@router.post("/{idea_id}/schedule/confirm", response_model=ConfirmScheduleResponse)
async def confirm_idea_schedule(
    idea_id: str,
    body: ConfirmScheduleBody,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_edit_access(idea, uid, db)

    add_to_cal_link = None
    try:
        dt = datetime.fromisoformat(body.datetime.replace("Z", "+00:00"))
        end_dt = dt + timedelta(minutes=idea.estimated_minutes or 120)
        params = urlencode({
            "action": "TEMPLATE",
            "text": idea.title,
            "dates": f"{dt.strftime('%Y%m%dT%H%M%SZ')}/{end_dt.strftime('%Y%m%dT%H%M%SZ')}",
            "location": idea.location_name or "",
            "details": f"Roam plan — {idea.slug}\n{idea.notes or ''}".strip(),
        })
        add_to_cal_link = f"https://calendar.google.com/calendar/render?{params}"
    except Exception:
        add_to_cal_link = None

    idea.suggested_times = [{
        "datetime": body.datetime,
        "score": 100,
        "icon": "✅",
        "note": "Confirmed",
        "calendar_link": add_to_cal_link,
    }]
    idea.status = "planned"
    idea.confirmed_datetime = body.datetime
    idea.calendar_link = add_to_cal_link
    await db.commit()

    return ConfirmScheduleResponse(calendar_event_id=idea.calendar_event_id, add_to_cal_link=add_to_cal_link)


@router.post("/{idea_id}/availability")
async def submit_availability(
    idea_id: str,
    body: AvailabilityRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Submit when you're free for this plan. Organizer sets organizer_availability; invitees set their share's submitted_slots."""
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_view_access(idea, uid, db)

    slots_payload = [{"start": s.start, "end": s.end} for s in body.slots]

    if idea.owner_id == uid:
        idea.organizer_availability = slots_payload
        await db.commit()
        return {"ok": True, "message": "Organizer availability saved"}
    share = await _get_share_for_user(idea_id, uid, db)
    if not share:
        raise HTTPException(status_code=403, detail="Only organizer or invited people can submit availability")
    share.submitted_slots = slots_payload
    await db.commit()
    return {"ok": True, "message": "Your availability saved"}


@router.patch("/{idea_id}/rsvp", response_model=IdeaShareOut)
async def rsvp_to_idea(
    idea_id: str,
    body: RSVPBody,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_view_access(idea, uid, db)

    if body.rsvp_status not in {"pending", "accepted", "declined", "unknown"}:
        raise HTTPException(status_code=400, detail="Invalid rsvp_status")

    share = await _get_share_for_user(idea_id, uid, db)
    if not share:
        share = IdeaShare(
            id=str(uuid.uuid4()),
            idea_id=idea_id,
            user_id=uid,
            role="viewer",
            rsvp_status=body.rsvp_status,
        )
        db.add(share)
    else:
        share.rsvp_status = body.rsvp_status

    await db.commit()
    await db.refresh(share)
    return await _build_share_out(share, db)


@router.patch("/{idea_id}/task", response_model=IdeaShareOut)
async def assign_task(
    idea_id: str,
    body: AssignTaskBody,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    idea = await _get_idea_or_404(idea_id, db)
    await _require_edit_access(idea, uid, db)

    share = await _get_share_for_user(idea_id, body.user_id, db)
    if not share:
        raise HTTPException(status_code=404, detail="Invitee not found")

    share.task = body.task
    await db.commit()
    await db.refresh(share)
    return await _build_share_out(share, db)


async def _get_idea_or_404(idea_id: str, db: AsyncSession) -> Idea:
    result = await db.execute(select(Idea).where(Idea.id == idea_id))
    idea = result.scalar_one_or_none()
    if not idea:
        raise HTTPException(status_code=404, detail="Idea not found")
    return idea


async def _get_share_for_user(idea_id: str, user_id: str, db: AsyncSession) -> IdeaShare | None:
    result = await db.execute(
        select(IdeaShare).where(IdeaShare.idea_id == idea_id, IdeaShare.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def _require_view_access(idea: Idea, uid: str, db: AsyncSession) -> None:
    if idea.owner_id == uid:
        return
    share = await _get_share_for_user(idea.id, uid, db)
    if not share:
        raise HTTPException(status_code=403, detail="Access denied")


async def _require_edit_access(idea: Idea, uid: str, db: AsyncSession) -> None:
    if idea.owner_id == uid:
        return
    share = await _get_share_for_user(idea.id, uid, db)
    if not share or share.role == "viewer":
        raise HTTPException(status_code=403, detail="Access denied")


async def _build_share_out(share: IdeaShare, db: AsyncSession) -> IdeaShareOut:
    user_result = await db.execute(select(User).where(User.id == share.user_id))
    user = user_result.scalar_one_or_none()
    return IdeaShareOut(
        id=share.id,
        idea_id=share.idea_id,
        user_id=share.user_id,
        role=share.role,
        rsvp_status=share.rsvp_status,
        task=share.task,
        created_at=share.created_at,
        user=(
            ShareUserOut(
                id=user.id,
                username=user.username,
                display_name=user.display_name,
                photo_url=user.photo_url,
            )
            if user
            else None
        ),
        guest_display_name=getattr(share, "guest_display_name", None),
        guest_email=getattr(share, "guest_email", None),
    )


async def _list_shares_for_idea(idea_id: str, db: AsyncSession) -> list[IdeaShareOut]:
    result = await db.execute(
        select(IdeaShare).where(IdeaShare.idea_id == idea_id).order_by(IdeaShare.created_at.asc())
    )
    shares = result.scalars().all()
    return [await _build_share_out(share, db) for share in shares]
