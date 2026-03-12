"""
E2E tests: users/me and users/me/stats (dev user).
"""
import pytest


async def test_me_returns_dev_user(client):
    """GET /users/me returns 200 and dev user when AUTH_ENABLED=false."""
    r = await client.get("/users/me")
    assert r.status_code == 200
    data = r.json()
    assert data["id"]
    assert "username" in data
    assert "display_name" in data


async def test_me_stats_returns_counts(client):
    """GET /users/me/stats returns ideas_count and plans_count."""
    r = await client.get("/users/me/stats")
    assert r.status_code == 200
    data = r.json()
    assert "ideas_count" in data
    assert "plans_count" in data
    assert isinstance(data["ideas_count"], int)
    assert isinstance(data["plans_count"], int)
