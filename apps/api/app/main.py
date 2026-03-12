from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import get_settings
from .middleware.auth import AuthMiddleware
from .routes import users, ideas, invites, scheduling, ingest, notifications, join, buckets, auth


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    # Startup safety guard
    if not settings.auth_enabled and settings.environment == "production":
        raise RuntimeError("AUTH_ENABLED=false is not allowed in production!")
    yield


app = FastAPI(
    title="Roam API",
    version="0.1.0",
    description="Social planning app backend",
    lifespan=lifespan,
)

settings = get_settings()

# CORS
allowed_origins = (
    ["*"]
    if settings.environment == "development"
    else [
        "https://getroam.app",
        "https://join.getroam.app",
        "https://roam-web.pages.dev",
    ]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth middleware (runs after CORS)
app.add_middleware(AuthMiddleware)

# Routers
app.include_router(users.router)
app.include_router(auth.router)
app.include_router(ideas.router)
app.include_router(invites.router)
app.include_router(scheduling.router)
app.include_router(ingest.router)
app.include_router(notifications.router)
app.include_router(join.router)
app.include_router(buckets.router)


@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok", "version": "0.1.0", "auth_enabled": settings.auth_enabled}
