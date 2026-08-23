import pytest
from httpx import AsyncClient
from app.services.email_service import email_service

@pytest.mark.asyncio
async def test_notices_crud_and_priority_pinning(client: AsyncClient, admin_token: str, resident_token: str):
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    res_headers = {"Authorization": f"Bearer {resident_token}"}

    # 1. Resident cannot post notices
    res_post = await client.post("/api/v1/notices/", json={
        "title": "Resident Announcement",
        "body": "Garage sale tomorrow."
    }, headers=res_headers)
    assert res_post.status_code == 403

    # 2. Admin posts regular notice
    n1_resp = await client.post("/api/v1/notices/", json={
        "title": "Regular Garden Maintenance",
        "body": "Lawns will be mowed on Friday morning.",
        "is_important": False
    }, headers=admin_headers)
    assert n1_resp.status_code == 201
    n1_id = n1_resp.json()["id"]

    # 3. Admin posts important notice
    n2_resp = await client.post("/api/v1/notices/", json={
        "title": "Power Shutdown for Transformer Servicing",
        "body": "Full society power shutdown from 1 PM to 4 PM.",
        "is_important": True
    }, headers=admin_headers)
    assert n2_resp.status_code == 201
    n2_id = n2_resp.json()["id"]

    # 4. Resident views notices - Important notice should be first!
    notices_resp = await client.get("/api/v1/notices/", headers=res_headers)
    assert notices_resp.status_code == 200
    notices = notices_resp.json()
    assert len(notices) >= 2
    assert notices[0]["id"] == n2_id
    assert notices[0]["is_important"] is True

    # Check mock email was sent for important notice
    if hasattr(email_service.provider, "sent_emails"):
        assert any("Power Shutdown" in e["subject"] for e in email_service.provider.sent_emails)

    # 5. Admin deletes notice
    del_resp = await client.delete(f"/api/v1/notices/{n1_id}", headers=admin_headers)
    assert del_resp.status_code == 204
