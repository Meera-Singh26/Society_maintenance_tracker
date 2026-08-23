import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_raise_complaint_and_list_my_complaints(client: AsyncClient, resident_token: str):
    headers = {"Authorization": f"Bearer {resident_token}"}
    
    # 1. Raise complaint
    complaint_payload = {
        "title": "Kitchen Sink Tap Leaking",
        "category": "Plumbing",
        "description": "Continuous drip under the main kitchen counter.",
        "photo_url": "/uploads/sample-leak.jpg"
    }
    resp = await client.post("/api/v1/complaints/", json=complaint_payload, headers=headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["title"] == "Kitchen Sink Tap Leaking"
    assert data["status"] == "Open"
    assert data["priority"] == "Medium"
    assert len(data["status_history"]) == 1
    assert data["status_history"][0]["to_status"] == "Open"
    complaint_id = data["id"]

    # 2. Resident lists their complaints
    my_resp = await client.get("/api/v1/complaints/my", headers=headers)
    assert my_resp.status_code == 200
    my_complaints = my_resp.json()
    assert len(my_complaints) >= 1
    assert any(c["id"] == complaint_id for c in my_complaints)

    # 3. Resident can view detail
    detail_resp = await client.get(f"/api/v1/complaints/{complaint_id}", headers=headers)
    assert detail_resp.status_code == 200
    assert detail_resp.json()["id"] == complaint_id

@pytest.mark.asyncio
async def test_admin_update_priority(client: AsyncClient, resident_token: str, admin_token: str):
    res_headers = {"Authorization": f"Bearer {resident_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Raise complaint as resident
    c_resp = await client.post("/api/v1/complaints/", json={
        "title": "Elevator Fan Stopped Working",
        "category": "Elevator",
        "description": "Exhaust fan inside Lift 1 is not running."
    }, headers=res_headers)
    assert c_resp.status_code == 201
    c_id = c_resp.json()["id"]

    # Resident cannot update priority (forbidden)
    forbidden_resp = await client.patch(f"/api/v1/complaints/{c_id}/priority", json={"priority": "High"}, headers=res_headers)
    assert forbidden_resp.status_code == 403

    # Admin updates priority to High
    admin_resp = await client.patch(f"/api/v1/complaints/{c_id}/priority", json={"priority": "High"}, headers=admin_headers)
    assert admin_resp.status_code == 200
    assert admin_resp.json()["priority"] == "High"
