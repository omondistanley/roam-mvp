from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models.notification import Notification
from ..schemas.notification import NotificationOut

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _uid(request: Request) -> str:
    return request.state.user["id"]


@router.get("", response_model=list[NotificationOut])
async def list_notifications(request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == uid)
        .order_by(Notification.created_at.desc())
        .limit(50)
    )
    return result.scalars().all()


@router.patch("/{notif_id}/read", response_model=NotificationOut)
async def mark_read(notif_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(
        select(Notification).where(Notification.id == notif_id, Notification.user_id == uid)
    )
    notif = result.scalar_one_or_none()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.read = True
    await db.commit()
    await db.refresh(notif)
    return notif


@router.post("/read-all")
async def mark_all_read(request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(
        select(Notification).where(Notification.user_id == uid, Notification.read.is_(False))
    )
    unread = result.scalars().all()
    for notif in unread:
        notif.read = True
    await db.commit()
    return {"updated": len(unread)}
