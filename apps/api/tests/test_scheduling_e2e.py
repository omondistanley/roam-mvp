"""
E2E tests: schedule slots and availability.

POST /schedule returns slots (manual availability or scoring).
POST /ideas/{id}/availability stores organizer/invitee availability.
"""
import pytest
from datetime import datetime, timedelta, timezone


async def test_schedule_returns_slots(client):
    """Create idea, then POST /schedule returns 200 and slots array."""
    create = await client.post("/ideas", json={"title": "Schedule Test Plan"})
    assert create.status_code == 201
    idea_id = create.json()["id"]

    r = await client.post(
        "/schedule",
        json={"idea_id": idea_id, "preference": "any", "duration_minutes": 60},
    )
    assert r.status_code == 200
    data = r.json()
    assert "slots" in data
    assert isinstance(data["slots"], list)
    # May be empty or have entries depending on manual availability
    for slot in data["slots"]:
        assert "datetime" in slot
        assert "score" in slot
        assert "icon" in slot


async def test_availability_submit_then_schedule(client):
    """Submit organizer availability, then get slots (overlap logic)."""
    create = await client.post("/ideas", json={"title": "Availability Test Plan"})
    assert create.status_code == 201
    idea_id = create.json()["id"]

    # Submit one range (ISO strings)
    now = datetime.now(timezone.utc)
    start = (now + timedelta(days=1)).replace(hour=14, minute=0, second=0, microsecond=0)
    end = start + timedelta(hours=2)
    avail = await client.post(
        f"/ideas/{idea_id}/availability",
        json={
            "slots": [
                {"start": start.isoformat(), "end": end.isoformat()},
            ]
        },
    )
    assert avail.status_code == 200

    # Get schedule — should use submitted availability
    r = await client.post(
        "/schedule",
        json={"idea_id": idea_id, "preference": "any", "duration_minutes": 60},
    )
    assert r.status_code == 200
    assert "slots" in r.json()
