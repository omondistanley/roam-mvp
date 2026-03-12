from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from ..database import get_db
from ..models.user import User
from ..models.idea import Idea
from ..schemas.user import UserOut, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


def _current_user(request: Request) -> dict:
    user = getattr(request.state, "user", None)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


@router.get("/me/stats")
async def get_me_stats(request: Request, db: AsyncSession = Depends(get_db)):
    """Return aggregate stats for profile: ideas_count, plans_count (planned + done)."""
    current = _current_user(request)
    uid = current["id"]
    ideas_count = await db.scalar(
        select(func.count()).select_from(Idea).where(Idea.owner_id == uid)
    )
    plans_count = await db.scalar(
        select(func.count()).select_from(Idea).where(
            Idea.owner_id == uid,
            Idea.status.in_(["planned", "done"]),
        )
    )
    return {"ideas_count": ideas_count or 0, "plans_count": plans_count or 0}


@router.get("/me", response_model=UserOut)
async def get_me(request: Request, db: AsyncSession = Depends(get_db)):
    current = _current_user(request)
    result = await db.execute(select(User).where(User.id == current["id"]))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/me", response_model=UserOut)
async def update_me(body: UserUpdate, request: Request, db: AsyncSession = Depends(get_db)):
    current = _current_user(request)
    result = await db.execute(select(User).where(User.id == current["id"]))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(user, field, value)

    await db.commit()
    await db.refresh(user)
    return user


@router.get("/check")
async def check_username(username: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.username == username))
    existing = result.scalar_one_or_none()
    return {"available": existing is None}


@router.get("/search")
async def search_users(q: str, db: AsyncSession = Depends(get_db)):
    if len(q) < 2:
        return []
    result = await db.execute(
        select(User).where(User.username.ilike(f"%{q}%")).limit(10)
    )
    users = result.scalars().all()
    return [{"id": u.id, "username": u.username, "display_name": u.display_name, "photo_url": u.photo_url} for u in users]


@router.get("/by-username/{username}", response_model=UserOut)
async def get_by_username(username: str, db: AsyncSession = Depends(get_db)):
    normalized = username if username.startswith("@") else f"@{username}"
    result = await db.execute(select(User).where(User.username == normalized))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
