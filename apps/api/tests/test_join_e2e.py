"""
E2E tests: public join page and RSVP flow.

Flow: create idea (as dev user) → GET /join/{slug} → POST /join/{slug}/rsvp with name.
"""
import pytest


async def test_health(client):
    """Public health check."""
    r = await client.get("/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert "auth_enabled" in data


async def test_join_page_404(client):
    """Unknown slug returns 404."""
    r = await client.get("/join/nonexistent-slug-xyz")
    assert r.status_code == 404


async def test_join_flow_create_idea_then_join_and_rsvp(client):
    """Create an idea, then open join page, then RSVP as guest."""
    # 1. Create idea (as dev user; no auth header when AUTH_ENABLED=false)
    create = await client.post(
        "/ideas",
        json={"title": "E2E Test Brunch", "raw_text": "Brunch next Saturday 10am"},
    )
    assert create.status_code == 201
    idea = create.json()
    idea_id = idea["id"]
    slug = idea["slug"]
    assert slug

    # 2. GET join page
    join_get = await client.get(f"/join/{slug}")
    assert join_get.status_code == 200
    page = join_get.json()
    assert page["slug"] == slug
    # Title may be the submitted title or ML-refined (e.g. "Brunch" from raw_text)
    assert page["title"] and ("Brunch" in page["title"] or page["title"] == "E2E Test Brunch")
    assert "organizer_username" in page
    assert "invitees" in page
    assert isinstance(page["invitees"], list)

    # 3. RSVP as guest (no account) with name
    rsvp = await client.post(
        f"/join/{slug}/rsvp",
        json={"response": "yes", "name": "Alex Guest", "email": "alex@test.com"},
    )
    assert rsvp.status_code == 200
    rsvp_data = rsvp.json()
    assert rsvp_data["success"] is True
    assert "add_to_cal_link" in rsvp_data

    # 4. GET join page again — invitees should include the guest (accepted)
    join_get2 = await client.get(f"/join/{slug}")
    assert join_get2.status_code == 200
    page2 = join_get2.json()
    invitees = page2.get("invitees") or []
    names = [inv.get("display_name") for inv in invitees]
    assert "Alex Guest" in names
    statuses = {inv.get("display_name"): inv.get("rsvp_status") for inv in invitees}
    assert statuses.get("Alex Guest") == "accepted"


async def test_join_rsvp_decline(client):
    """RSVP 'no' and check message."""
    create = await client.post("/ideas", json={"title": "Decline Test Plan"})
    assert create.status_code == 201
    slug = create.json()["slug"]

    r = await client.post(f"/join/{slug}/rsvp", json={"response": "no", "name": "Decliner"})
    assert r.status_code == 200
    assert r.json()["success"] is True
    assert "add_to_cal_link" not in r.json() or r.json()["add_to_cal_link"] is None
