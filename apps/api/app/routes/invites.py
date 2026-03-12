import uuid
import secrets
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from ..database import get_db
from ..models.idea import Idea
from ..models.idea_share import IdeaShare
from ..models.user import User
from ..models.notification import Notification
from ..schemas.invite import (
    InviteCreate,
    InviteUpdate,
    InviteOut,
    InviteBulkCreate,
    InviteUserOut,
)
from ..services.expo_push import send_push
from ..services.resend_email import send_email

router = APIRouter(prefix="/ideas/{idea_id}/invites", tags=["invites"])


def _uid(request: Request) -> str:
    return request.state.user["id"]


async def _get_idea_or_403(idea_id: str, uid: str, db: AsyncSession) -> Idea:
    result = await db.execute(select(Idea).where(Idea.id == idea_id))
    idea = result.scalar_one_or_none()
    if not idea:
        raise HTTPException(status_code=404, detail="Idea not found")
    if idea.owner_id != uid:
        share_result = await db.execute(
            select(IdeaShare).where(IdeaShare.idea_id == idea_id, IdeaShare.user_id == uid)
        )
        if not share_result.scalar_one_or_none():
            raise HTTPException(status_code=403, detail="Access denied")
    return idea


@router.get("", response_model=list[InviteOut])
async def list_invites(idea_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    await _get_idea_or_403(idea_id, uid, db)
    result = await db.execute(select(IdeaShare).where(IdeaShare.idea_id == idea_id))
    shares = result.scalars().all()
    return [await _to_invite_out(share, db) for share in shares]


@router.post("", response_model=list[InviteOut], status_code=201)
async def create_invite(
    idea_id: str,
    body: InviteCreate | InviteBulkCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    idea = await _get_idea_or_403(idea_id, uid, db)

    # Only owner can invite
    if idea.owner_id != uid:
        raise HTTPException(status_code=403, detail="Only organizer can invite")

    if isinstance(body, InviteCreate):
        invites = [{"identifier": body.identifier, "role": body.role, "task": body.task}]
    else:
        invites = []
        for inv in body.invitees:
            identifier = inv.username or inv.email or inv.phone
            if identifier:
                invites.append({"identifier": identifier, "role": body.role, "task": body.task})

    if not invites:
        raise HTTPException(status_code=400, detail="No valid invitees provided")

    created: list[IdeaShare] = []
    for item in invites:
        identifier = item["identifier"]
        invitee_user = await _find_user(identifier, db)
        is_guest = invitee_user is None
        guest_email = identifier if "@" in identifier else None
        guest_display_name = identifier.strip() if is_guest else None

        if invitee_user:
            existing = await db.execute(
                select(IdeaShare).where(IdeaShare.idea_id == idea_id, IdeaShare.user_id == invitee_user.id)
            )
            if existing.scalar_one_or_none():
                continue
            share = IdeaShare(
                id=str(uuid.uuid4()),
                idea_id=idea_id,
                user_id=invitee_user.id,
                role=item["role"],
                rsvp_status="pending",
                task=item["task"],
                invite_token=secrets.token_urlsafe(24),
            )
            db.add(Notification(
                id=str(uuid.uuid4()),
                user_id=invitee_user.id,
                type="task" if item["task"] else "invite",
                idea_id=idea_id,
                text=f"You've been invited to '{idea.title}'",
            ))
        else:
            existing_q = select(IdeaShare).where(
                IdeaShare.idea_id == idea_id,
                IdeaShare.user_id.is_(None),
            )
            if guest_email:
                existing_q = existing_q.where(IdeaShare.guest_email == guest_email)
            else:
                existing_q = existing_q.where(IdeaShare.guest_display_name == guest_display_name)
            existing = await db.execute(existing_q)
            if existing.scalar_one_or_none():
                continue
            share = IdeaShare(
                id=str(uuid.uuid4()),
                idea_id=idea_id,
                user_id=None,
                guest_display_name=guest_display_name or "Guest",
                guest_email=guest_email,
                role=item["role"],
                rsvp_status="pending",
                task=item["task"],
                invite_token=secrets.token_urlsafe(24),
            )
        db.add(share)
        created.append(share)

    await db.commit()

    # Best-effort push/email after DB commit.
    rsvp_base = f"https://join.getroam.app/join/{idea.slug}"
    for share in created:
        await db.refresh(share)
        rsvp_link = f"{rsvp_base}?token={share.invite_token}" if share.invite_token else rsvp_base
        if share.user_id:
            user_result = await db.execute(select(User).where(User.id == share.user_id))
            invitee_user = user_result.scalar_one_or_none()
            if invitee_user:
                if invitee_user.expo_push_token:
                    await send_push(
                        token=invitee_user.expo_push_token,
                        title="You're invited!",
                        body=f"Join '{idea.title}'",
                        data={"idea_id": idea_id, "type": "invite"},
                    )
                if invitee_user.email:
                    await send_email(
                        to=invitee_user.email,
                        template="invite",
                        params={
                            "title": idea.title,
                            "organizer": request.state.user.get("display_name", "Someone"),
                            "datetime_str": idea.confirmed_datetime or "Time TBD",
                            "location": idea.location_name or "Location TBD",
                            "task": share.task,
                            "rsvp_link": rsvp_link,
                        },
                    )
        elif share.guest_email:
            await send_email(
                to=share.guest_email,
                template="invite",
                params={
                    "title": idea.title,
                    "organizer": request.state.user.get("display_name", "Someone"),
                    "datetime_str": idea.confirmed_datetime or "Time TBD",
                    "location": idea.location_name or "Location TBD",
                    "task": share.task,
                    "rsvp_link": rsvp_link,
                },
            )

    return [await _to_invite_out(share, db) for share in created]


@router.patch("/{inv_id}", response_model=InviteOut)
async def update_invite(
    idea_id: str,
    inv_id: str,
    body: InviteUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    result = await db.execute(select(IdeaShare).where(IdeaShare.id == inv_id, IdeaShare.idea_id == idea_id))
    share = result.scalar_one_or_none()
    if not share:
        raise HTTPException(status_code=404, detail="Invite not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(share, field, value)

    await db.commit()
    await db.refresh(share)

    # Notify organizer if RSVP changed
    if body.rsvp_status == "accepted":
        idea_result = await db.execute(select(Idea).where(Idea.id == idea_id))
        idea = idea_result.scalar_one_or_none()
        if idea:
            owner_result = await db.execute(select(User).where(User.id == idea.owner_id))
            owner = owner_result.scalar_one_or_none()
            if owner and owner.expo_push_token:
                if share.user_id:
                    user_result = await db.execute(select(User).where(User.id == share.user_id))
                    invitee = user_result.scalar_one_or_none()
                    name = invitee.display_name if invitee else "Someone"
                else:
                    name = share.guest_display_name or "Someone"
                await send_push(
                    token=owner.expo_push_token,
                    title="New RSVP!",
                    body=f"{name} accepted '{idea.title}'",
                    data={"idea_id": idea_id, "type": "accepted"},
                )

    return await _to_invite_out(share, db)


@router.delete("/{inv_id}", status_code=204)
async def delete_invite(
    idea_id: str,
    inv_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    uid = _uid(request)
    idea = await _get_idea_or_403(idea_id, uid, db)
    if idea.owner_id != uid:
        raise HTTPException(status_code=403, detail="Only organizer can remove people")

    result = await db.execute(
        select(IdeaShare).where(
            IdeaShare.idea_id == idea_id,
            or_(IdeaShare.id == inv_id, IdeaShare.user_id == inv_id),
        )
    )
    share = result.scalar_one_or_none()
    if not share:
        raise HTTPException(status_code=404, detail="Invite not found")
    if share.role == "organizer":
        raise HTTPException(status_code=400, detail="Cannot remove organizer")

    # Get user info for email
    user_result = await db.execute(select(User).where(User.id == share.user_id))
    removed_user = user_result.scalar_one_or_none()

    await db.delete(share)
    await db.commit()

    # Send removal email + push
    if removed_user:
        organizer = request.state.user
        if removed_user.email:
            await send_email(
                to=removed_user.email,
                template="removed",
                params={"title": idea.title, "organizer": organizer.get("display_name", "organizer")},
            )
        if removed_user.expo_push_token:
            await send_push(
                token=removed_user.expo_push_token,
                title="Removed from plan",
                body=f"You were removed from '{idea.title}'",
                data={"idea_id": idea_id, "type": "removed"},
            )


async def _find_user(identifier: str, db: AsyncSession) -> User | None:
    if identifier.startswith("@"):
        result = await db.execute(select(User).where(User.username == identifier))
        return result.scalar_one_or_none()
    if "@" in identifier:
        result = await db.execute(select(User).where(User.email == identifier))
        return result.scalar_one_or_none()
    return None


async def _to_invite_out(share: IdeaShare, db: AsyncSession) -> InviteOut:
    user = None
    if share.user_id:
        user_result = await db.execute(select(User).where(User.id == share.user_id))
        user = user_result.scalar_one_or_none()
    return InviteOut(
        id=share.id,
        idea_id=share.idea_id,
        user_id=share.user_id,
        role=share.role,
        rsvp_status=share.rsvp_status,
        task=share.task,
        created_at=share.created_at,
        user=(
            InviteUserOut(
                id=user.id,
                username=user.username,
                display_name=user.display_name,
                photo_url=user.photo_url,
            )
            if user
            else None
        ),
        guest_display_name=share.guest_display_name,
        guest_email=share.guest_email,
    )
