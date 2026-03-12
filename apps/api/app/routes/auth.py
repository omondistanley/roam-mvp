import random
import re
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import get_settings
from ..database import get_db
from ..models.otp_token import OTPToken
from ..models.user import User

router = APIRouter(prefix="/auth", tags=["auth"])


class OTPSendRequest(BaseModel):
    phone: str


class OTPSendResponse(BaseModel):
    success: bool = True
    expires_in_seconds: int = 600


class OTPVerifyRequest(BaseModel):
    phone: str
    token: str


class OTPVerifyResponse(BaseModel):
    firebase_token: str


def _normalize_phone(phone: str) -> str:
    cleaned = phone.strip()
    if not cleaned:
        return cleaned
    digits = re.sub(r"\D", "", cleaned)
    if cleaned.startswith("+"):
        return f"+{digits}"
    return digits


def _otp() -> str:
    return "".join(random.choices("0123456789", k=6))


def _username_base(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    tail = digits[-6:] if digits else "user"
    return f"@user_{tail}"


async def _unique_username(base: str, db: AsyncSession) -> str:
    for i in range(10):
        candidate = base if i == 0 else f"{base}{i}"
        result = await db.execute(select(User).where(User.username == candidate))
        if result.scalar_one_or_none() is None:
            return candidate
    return f"{base}{random.randint(1000, 9999)}"


@router.post("/otp/send", response_model=OTPSendResponse)
async def send_otp(body: OTPSendRequest, db: AsyncSession = Depends(get_db)):
    phone = _normalize_phone(body.phone)
    if not phone:
        raise HTTPException(status_code=400, detail="Phone is required")

    token = _otp()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)

    result = await db.execute(select(OTPToken).where(OTPToken.phone == phone))
    row = result.scalar_one_or_none()
    if row:
        row.token = token
        row.expires_at = expires_at
    else:
        db.add(OTPToken(
            id=str(uuid.uuid4()),
            phone=phone,
            token=token,
            expires_at=expires_at,
        ))
    await db.commit()

    # Dev convenience for local testing.
    settings = get_settings()
    if settings.environment == "development":
        import logging
        logging.getLogger(__name__).info("OTP for %s: %s", phone, token)

    return OTPSendResponse()


@router.post("/otp/verify", response_model=OTPVerifyResponse)
async def verify_otp(body: OTPVerifyRequest, db: AsyncSession = Depends(get_db)):
    phone = _normalize_phone(body.phone)
    token = body.token.strip()
    now = datetime.now(timezone.utc)

    result = await db.execute(select(OTPToken).where(OTPToken.phone == phone))
    row = result.scalar_one_or_none()
    if not row or row.token != token or row.expires_at < now:
        raise HTTPException(status_code=401, detail="Invalid or expired OTP")

    firebase_uid = f"phone:{phone}"
    user_result = await db.execute(select(User).where(User.firebase_uid == firebase_uid))
    user = user_result.scalar_one_or_none()
    if not user:
        base = _username_base(phone)
        username = await _unique_username(base, db)
        user = User(
            id=str(uuid.uuid4()),
            firebase_uid=firebase_uid,
            username=username,
            email=None,
            display_name="Roam User",
            is_onboarded=False,
        )
        db.add(user)

    await db.delete(row)
    await db.commit()

    settings = get_settings()
    if not settings.auth_enabled:
        return OTPVerifyResponse(firebase_token="dev-token")

    try:
        import firebase_admin
        from firebase_admin import auth as firebase_auth, credentials

        if not firebase_admin._apps:
            cred = credentials.Certificate({
                "type": "service_account",
                "project_id": settings.firebase_project_id,
                "private_key": settings.firebase_private_key.replace("\\n", "\n"),
                "client_email": settings.firebase_client_email,
            })
            firebase_admin.initialize_app(cred)

        custom_token = firebase_auth.create_custom_token(firebase_uid)
        token_str = custom_token.decode("utf-8") if isinstance(custom_token, bytes) else str(custom_token)
        return OTPVerifyResponse(firebase_token=token_str)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"OTP verification failed: {exc}")
