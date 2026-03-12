import os
import logging
from typing import Optional
from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from sqlalchemy import select
from ..config import get_settings
from ..database import _get_session_factory
from ..models.user import User

logger = logging.getLogger(__name__)

DEV_STUB_USER = {
    "id": "dev-user-001",
    "firebase_uid": "dev",
    "username": "@dev",
    "email": "dev@local.test",
    "display_name": "Dev User",
    "photo_url": None,
    "expo_push_token": None,
    "is_onboarded": True,
    "city": None,
}

# Public routes that don't require auth
PUBLIC_PATHS = {"/health", "/docs", "/openapi.json", "/redoc"}
PUBLIC_PATH_PREFIXES = ("/join/", "/auth/otp/")


def _is_public(path: str) -> bool:
    if path in PUBLIC_PATHS:
        return True
    return any(path.startswith(prefix) for prefix in PUBLIC_PATH_PREFIXES)


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        settings = get_settings()

        if _is_public(request.url.path):
            return await call_next(request)

        if not settings.auth_enabled:
            request.state.user = DEV_STUB_USER
            # Ensure the dev stub user row exists in the DB
            try:
                factory = _get_session_factory()
                async with factory() as session:
                    result = await session.execute(
                        select(User).where(User.id == DEV_STUB_USER["id"])
                    )
                    if result.scalar_one_or_none() is None:
                        session.add(User(
                            id=DEV_STUB_USER["id"],
                            firebase_uid=DEV_STUB_USER["firebase_uid"],
                            username=DEV_STUB_USER["username"],
                            email=DEV_STUB_USER["email"],
                            display_name=DEV_STUB_USER["display_name"],
                            is_onboarded=True,
                        ))
                        await session.commit()
            except Exception as exc:
                logger.warning("Dev stub user upsert failed: %s", exc)
            return await call_next(request)

        # Extract Bearer token
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return JSONResponse(status_code=401, content={"detail": "Missing auth token"})

        token = auth_header.removeprefix("Bearer ").strip()

        try:
            import firebase_admin
            from firebase_admin import auth as firebase_auth, credentials

            # Initialise Firebase Admin SDK once
            if not firebase_admin._apps:
                cred = credentials.Certificate({
                    "type": "service_account",
                    "project_id": settings.firebase_project_id,
                    "private_key": settings.firebase_private_key.replace("\\n", "\n"),
                    "client_email": settings.firebase_client_email,
                })
                firebase_admin.initialize_app(cred)

            decoded = firebase_auth.verify_id_token(token)
            firebase_uid = decoded["uid"]
        except Exception as exc:
            logger.warning("Token verification failed: %s", exc)
            return JSONResponse(status_code=401, content={"detail": "Invalid auth token"})

        # Upsert user in DB
        try:
            factory = _get_session_factory()
            async with factory() as session:
                result = await session.execute(
                    select(User).where(User.firebase_uid == firebase_uid)
                )
                user = result.scalar_one_or_none()

                if user is None:
                    user = User(
                        firebase_uid=firebase_uid,
                        username=f"@user_{firebase_uid[:8]}",
                        email=decoded.get("email"),
                        display_name=decoded.get("name", "Roam User"),
                        photo_url=decoded.get("picture"),
                        is_onboarded=False,
                    )
                    session.add(user)
                    await session.commit()
                    await session.refresh(user)

                request.state.user = {
                    "id": user.id,
                    "firebase_uid": user.firebase_uid,
                    "username": user.username,
                    "email": user.email,
                    "display_name": user.display_name,
                    "photo_url": user.photo_url,
                    "expo_push_token": user.expo_push_token,
                    "is_onboarded": user.is_onboarded,
                    "city": user.city,
                }
        except Exception as exc:
            logger.error("DB error during auth upsert: %s", exc)
            return JSONResponse(status_code=500, content={"detail": "Auth DB error"})

        return await call_next(request)
