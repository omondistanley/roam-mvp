"""
Pytest fixtures for API E2E tests.

Requires: AUTH_ENABLED=false, DATABASE_URL pointing to a Postgres DB with schema
applied (alembic upgrade head). The dev stub user is created by auth middleware
on first request.

Uses httpx.AsyncClient + ASGITransport so the app runs in the same event loop
as the tests. A session-scoped event_loop is required so asyncpg/DB connections
are not attached to a different loop (pytest-asyncio creates a new loop per test
by default, which causes "Future attached to a different loop" with the app).
"""
import asyncio
import os
import pytest
from httpx import AsyncClient, ASGITransport

# Ensure test env before importing app (so get_settings() sees them)
os.environ.setdefault("AUTH_ENABLED", "false")
os.environ.setdefault("ENVIRONMENT", "test")

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def event_loop():
    """Single event loop for the test session so the app and asyncpg share it."""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
async def client():
    """Async HTTP client that runs the ASGI app in the same event loop as tests."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


@pytest.fixture
def api_client(client):
    """Alias for client (no auth headers needed when AUTH_ENABLED=false)."""
    return client
