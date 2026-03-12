import uuid
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models.bucket import Bucket

router = APIRouter(prefix="/buckets", tags=["buckets"])


def _uid(request: Request) -> str:
    return request.state.user["id"]


class BucketCreate(BaseModel):
    name: str
    emoji: str = "🗂"


class BucketUpdate(BaseModel):
    name: Optional[str] = None
    emoji: Optional[str] = None


class BucketOut(BaseModel):
    id: str
    owner_id: str
    name: str
    emoji: str
    sort_order: int

    model_config = {"from_attributes": True}


class ReorderItem(BaseModel):
    id: str
    sort_order: int


@router.get("", response_model=list[BucketOut])
async def list_buckets(request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(
        select(Bucket).where(Bucket.owner_id == uid).order_by(Bucket.sort_order)
    )
    return result.scalars().all()


@router.post("", response_model=BucketOut, status_code=201)
async def create_bucket(body: BucketCreate, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    # Get next sort order
    result = await db.execute(select(Bucket).where(Bucket.owner_id == uid))
    count = len(result.scalars().all())

    bucket = Bucket(
        id=str(uuid.uuid4()),
        owner_id=uid,
        name=body.name,
        emoji=body.emoji,
        sort_order=count,
    )
    db.add(bucket)
    await db.commit()
    await db.refresh(bucket)
    return bucket


@router.patch("/{bucket_id}", response_model=BucketOut)
async def update_bucket(bucket_id: str, body: BucketUpdate, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(select(Bucket).where(Bucket.id == bucket_id, Bucket.owner_id == uid))
    bucket = result.scalar_one_or_none()
    if not bucket:
        raise HTTPException(status_code=404, detail="Bucket not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(bucket, field, value)

    await db.commit()
    await db.refresh(bucket)
    return bucket


@router.delete("/{bucket_id}", status_code=204)
async def delete_bucket(bucket_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    result = await db.execute(select(Bucket).where(Bucket.id == bucket_id, Bucket.owner_id == uid))
    bucket = result.scalar_one_or_none()
    if not bucket:
        raise HTTPException(status_code=404, detail="Bucket not found")
    await db.delete(bucket)
    await db.commit()


@router.patch("/reorder", status_code=200)
async def reorder_buckets(items: list[ReorderItem], request: Request, db: AsyncSession = Depends(get_db)):
    uid = _uid(request)
    for item in items:
        result = await db.execute(select(Bucket).where(Bucket.id == item.id, Bucket.owner_id == uid))
        bucket = result.scalar_one_or_none()
        if bucket:
            bucket.sort_order = item.sort_order
    await db.commit()
    return {"updated": len(items)}
