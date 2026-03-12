"""
E2E tests: ideas CRUD and list (with dev user).
"""
import pytest


async def test_list_ideas_empty_or_returns_list(client):
    """GET /ideas returns 200 and a list."""
    r = await client.get("/ideas")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


async def test_create_idea_returns_slug(client):
    """POST /ideas with title creates idea and returns slug."""
    r = await client.post("/ideas", json={"title": "My Test Plan"})
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "My Test Plan"
    assert data["slug"]
    assert data["id"]
    assert data["owner_id"]


async def test_get_idea_by_id(client):
    """Create idea then GET /ideas/{id} returns it."""
    create = await client.post("/ideas", json={"title": "Get By Id Plan"})
    assert create.status_code == 201
    idea_id = create.json()["id"]

    r = await client.get(f"/ideas/{idea_id}")
    assert r.status_code == 200
    assert r.json()["id"] == idea_id
    assert r.json()["slug"]


async def test_list_ideas_includes_created(client):
    """After creating, list should include the new idea."""
    create = await client.post("/ideas", json={"title": "List Include Plan"})
    assert create.status_code == 201
    idea_id = create.json()["id"]

    r = await client.get("/ideas")
    assert r.status_code == 200
    ids = [i["id"] for i in r.json()]
    assert idea_id in ids


async def test_list_ideas_filter_status(client):
    """GET /ideas?status=done returns only done (or empty)."""
    r = await client.get("/ideas?status=done")
    assert r.status_code == 200
    assert isinstance(r.json(), list)
    for idea in r.json():
        assert idea["status"] == "done"


async def test_update_idea_status_cancelled(client):
    """PATCH /ideas/{id} with status=cancelled updates the idea."""
    create = await client.post("/ideas", json={"title": "To Cancel Plan"})
    assert create.status_code == 201
    idea_id = create.json()["id"]

    r = await client.patch(f"/ideas/{idea_id}", json={"status": "cancelled"})
    assert r.status_code == 200
    assert r.json()["status"] == "cancelled"

    get_r = await client.get(f"/ideas/{idea_id}")
    assert get_r.status_code == 200
    assert get_r.json()["status"] == "cancelled"


async def test_delete_idea(client):
    """DELETE /ideas/{id} removes the idea (soft delete); 404 on subsequent GET."""
    create = await client.post("/ideas", json={"title": "To Delete Plan"})
    assert create.status_code == 201
    idea_id = create.json()["id"]

    r = await client.delete(f"/ideas/{idea_id}")
    assert r.status_code == 204

    get_r = await client.get(f"/ideas/{idea_id}")
    assert get_r.status_code == 404
