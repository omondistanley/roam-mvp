"""Public web invite routes — no auth required."""
import re
import secrets
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models.idea import Idea
from ..models.idea_share import IdeaShare
from ..models.user import User
from ..models.notification import Notification
from ..schemas.join import (
    JoinPageOut,
    RSVPRequest,
    RSVPResponse,
    AttendeePreview,
    InviteeJoinItem,
)
from ..services.expo_push import send_push
from ..services.google_calendar import create_event_for_roam_user
from datetime import datetime, timedelta
from urllib.parse import urlencode

router = APIRouter(prefix="/join", tags=["join"])


def _normalize_name(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").strip().lower())


async def _share_to_invitee_item(share: IdeaShare, db: AsyncSession) -> InviteeJoinItem:
    if share.user_id:
        u_result = await db.execute(select(User).where(User.id == share.user_id))
        u = u_result.scalar_one_or_none()
        display_name = u.display_name if u else share.user_id
        username = u.username if u else None
    else:
        display_name = share.guest_display_name or "Guest"
        username = None
    return InviteeJoinItem(
        display_name=display_name,
        username=username,
        rsvp_status=share.rsvp_status,
        task=share.task,
    )


@router.get("/{slug}", response_model=JoinPageOut)
async def get_join_page(
    slug: str,
    db: AsyncSession = Depends(get_db),
    token: str | None = Query(None, alias="token"),
):
    result = await db.execute(select(Idea).where(Idea.slug == slug))
    idea = result.scalar_one_or_none()
    if not idea:
        raise HTTPException(status_code=404, detail="Plan not found")

    owner_result = await db.execute(select(User).where(User.id == idea.owner_id))
    owner = owner_result.scalar_one_or_none()

    shares_result = await db.execute(select(IdeaShare).where(IdeaShare.idea_id == idea.id))
    all_shares = shares_result.scalars().all()

    invitees: list[InviteeJoinItem] = []
    attendees: list[AttendeePreview] = []
    task_for_viewer: str | None = None
    share_for_token = None

    for share in all_shares:
        item = await _share_to_invitee_item(share, db)
        invitees.append(item)
        if share.rsvp_status == "accepted":
            if share.user_id:
                u_result = await db.execute(select(User).where(User.id == share.user_id))
                u = u_result.scalar_one_or_none()
                if u:
                    attendees.append(AttendeePreview(display_name=u.display_name, photo_url=u.photo_url))
            else:
                attendees.append(AttendeePreview(display_name=share.guest_display_name or "Guest", photo_url=None))
        if token and share.invite_token == token:
            share_for_token = share

    if share_for_token:
        task_for_viewer = share_for_token.task

    plan_datetime = None
    calendar_link = idea.calendar_link
    if idea.suggested_times:
        first = idea.suggested_times[0]
        plan_datetime = first.get("datetime")
        if not calendar_link:
            calendar_link = first.get("calendar_link")

    return JoinPageOut(
        slug=slug,
        title=idea.title,
        plan_datetime=plan_datetime,
        location_name=idea.location_name,
        lat=idea.lat,
        lng=idea.lng,
        organizer_username=owner.username if owner else "@unknown",
        organizer_display_name=owner.display_name if owner else "Unknown",
        attendees=attendees,
        invitees=invitees,
        task_for_viewer=task_for_viewer,
        calendar_link=calendar_link,
        suggested_times=list(idea.suggested_times or []),
        tags=list(idea.tags or []),
        estimated_minutes=idea.estimated_minutes,
    )


def _build_add_to_cal_link(idea: Idea) -> str | None:
    add_to_cal_link = idea.calendar_link
    if not add_to_cal_link and idea.suggested_times:
        first = idea.suggested_times[0]
        add_to_cal_link = first.get("calendar_link")
        if not add_to_cal_link:
            plan_dt_str = first.get("datetime")
            if plan_dt_str:
                try:
                    dt = datetime.fromisoformat(plan_dt_str.replace("Z", "+00:00"))
                    end_dt = dt + timedelta(minutes=idea.estimated_minutes or 120)
                    params = urlencode({
                        "action": "TEMPLATE",
                        "text": idea.title,
                        "dates": f"{dt.strftime('%Y%m%dT%H%M%SZ')}/{end_dt.strftime('%Y%m%dT%H%M%SZ')}",
                        "location": idea.location_name or "",
                    })
                    return f"https://calendar.google.com/calendar/render?{params}"
                except Exception:
                    pass
    return add_to_cal_link


@router.post("/{slug}/rsvp", response_model=RSVPResponse)
async def submit_rsvp(slug: str, body: RSVPRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Idea).where(Idea.slug == slug))
    idea = result.scalar_one_or_none()
    if not idea:
        raise HTTPException(status_code=404, detail="Plan not found")

    owner_result = await db.execute(select(User).where(User.id == idea.owner_id))
    owner = owner_result.scalar_one_or_none()

    share: IdeaShare | None = None
    rsvp_name = body.name or "Someone"

    if body.invite_token:
        s_result = await db.execute(
            select(IdeaShare).where(
                IdeaShare.idea_id == idea.id,
                IdeaShare.invite_token == body.invite_token,
            )
        )
        share = s_result.scalar_one_or_none()
        if share:
            share.rsvp_status = "accepted" if body.response == "yes" else "declined"
            if share.user_id:
                u_result = await db.execute(select(User).where(User.id == share.user_id))
                u = u_result.scalar_one_or_none()
                rsvp_name = u.display_name if u else (u.username or rsvp_name)
            else:
                rsvp_name = share.guest_display_name or rsvp_name

    if share is None and (body.name or body.email):
        name_norm = _normalize_name(body.name or "")
        email_norm = (body.email or "").strip().lower() if body.email else ""

        shares_result = await db.execute(
            select(IdeaShare).where(
                IdeaShare.idea_id == idea.id,
                IdeaShare.rsvp_status == "pending",
            )
        )
        pending_shares = shares_result.scalars().all()

        for s in pending_shares:
            if s.user_id:
                u_result = await db.execute(select(User).where(User.id == s.user_id))
                u = u_result.scalar_one_or_none()
                if u and (
                    _normalize_name(u.display_name) == name_norm
                    or _normalize_name(u.username) == name_norm
                    or (email_norm and u.email and u.email.strip().lower() == email_norm)
                ):
                    share = s
                    share.rsvp_status = "accepted" if body.response == "yes" else "declined"
                    rsvp_name = u.display_name
                    break
            else:
                if (
                    _normalize_name(s.guest_display_name or "") == name_norm
                    or (email_norm and s.guest_email and s.guest_email.strip().lower() == email_norm)
                ):
                    share = s
                    share.rsvp_status = "accepted" if body.response == "yes" else "declined"
                    rsvp_name = s.guest_display_name or rsvp_name
                    break

        if share is None:
            share = IdeaShare(
                id=str(uuid.uuid4()),
                idea_id=idea.id,
                user_id=None,
                guest_display_name=body.name or body.email or "Guest",
                guest_email=body.email,
                role="viewer",
                rsvp_status="accepted" if body.response == "yes" else "declined",
                invite_token=secrets.token_urlsafe(24),
            )
            db.add(share)

    if share is not None:
        await db.flush()

    notif = Notification(
        id=str(uuid.uuid4()),
        user_id=idea.owner_id,
        type="accepted" if body.response == "yes" else "declined",
        idea_id=idea.id,
        text=f"{rsvp_name} {'accepted' if body.response == 'yes' else 'declined'} '{idea.title}'",
    )
    db.add(notif)
    await db.commit()

    if owner and owner.expo_push_token:
        await send_push(
            token=owner.expo_push_token,
            title="New RSVP!" if body.response == "yes" else "RSVP declined",
            body=f"{rsvp_name} {'is in' if body.response == 'yes' else 'declined'} for '{idea.title}'",
            data={"idea_id": idea.id, "type": "rsvp"},
        )

    add_to_cal_link = None
    if body.response == "yes":
        add_to_cal_link = _build_add_to_cal_link(idea)
        # Auto-add to calendar for Roam users with linked Google Calendar
        if share and share.user_id:
            accepter_result = await db.execute(select(User).where(User.id == share.user_id))
            accepter = accepter_result.scalar_one_or_none()
            if accepter and getattr(accepter, "google_calendar_refresh_token", None):
                start_dt = idea.confirmed_datetime
                if not start_dt and idea.suggested_times:
                    start_dt = idea.suggested_times[0].get("datetime") if isinstance(idea.suggested_times[0], dict) else None
                if start_dt:
                    await create_event_for_roam_user(
                        refresh_token=accepter.google_calendar_refresh_token,
                        title=idea.title,
                        start_datetime=start_dt,
                        duration_minutes=idea.estimated_minutes or 120,
                        location=idea.location_name,
                        description=idea.notes,
                    )
                    add_to_cal_link = None  # Event already added; no need to show link

    return RSVPResponse(
        success=True,
        message="You're going!" if body.response == "yes" else "Maybe next time!",
        add_to_cal_link=add_to_cal_link,
    )
