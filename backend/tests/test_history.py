import pytest
from httpx import AsyncClient
from app.services.email_service import email_service

@pytest.mark.asyncio
async def test_full_complaint_status_lifecycle_and_history(client: AsyncClient, resident_token: str, admin_token: str):
    res_headers = {"Authorization": f"Bearer {resident_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Resident raises complaint
    create_resp = await client.post("/api/v1/complaints/", json={
        "title": "Main Gate Intercom Buzzing",
        "category": "Security",
        "description": "Buzzing noise whenever flat button is pressed."
    }, headers=res_headers)
    assert create_resp.status_code == 201
    c_data = create_resp.json()
    complaint_id = c_data["id"]

    # Check initial history
    assert len(c_data["status_history"]) == 1
    assert c_data["status_history"][0]["from_status"] is None
    assert c_data["status_history"][0]["to_status"] == "Open"
    assert c_data["status_history"][0]["note"] == "Complaint raised by resident."

    # 2. Admin updates status to "In Progress" with note
    prog_resp = await client.patch(
        f"/api/v1/complaints/{complaint_id}/status",
        json={"status": "In Progress", "note": "Assigned technician Dave to inspect intercom."},
        headers=admin_headers
    )
    assert prog_resp.status_code == 200
    prog_data = prog_resp.json()
    assert prog_data["status"] == "In Progress"
    assert len(prog_data["status_history"]) == 2
    assert prog_data["status_history"][1]["from_status"] == "Open"
    assert prog_data["status_history"][1]["to_status"] == "In Progress"
    assert prog_data["status_history"][1]["note"] == "Assigned technician Dave to inspect intercom."
    assert prog_data["status_history"][1]["actor"]["name"] == "Admin User"

    # 3. Admin updates status to "Resolved" with note
    res_resp = await client.patch(
        f"/api/v1/complaints/{complaint_id}/status",
        json={"status": "Resolved", "note": "Rewired power connector. Verified crystal clear audio."},
        headers=admin_headers
    )
    assert res_resp.status_code == 200
    res_data = res_resp.json()
    assert res_data["status"] == "Resolved"
    assert res_data["resolved_at"] is not None
    assert len(res_data["status_history"]) == 3
    assert res_data["status_history"][2]["from_status"] == "In Progress"
    assert res_data["status_history"][2]["to_status"] == "Resolved"
    assert res_data["status_history"][2]["note"] == "Rewired power connector. Verified crystal clear audio."

    # 4. Once Resolved, complaint is closed - further status updates must be rejected
    reopen_resp = await client.patch(
        f"/api/v1/complaints/{complaint_id}/status",
        json={"status": "In Progress", "note": "Trying to reopen"},
        headers=admin_headers
    )
    assert reopen_resp.status_code == 400
    assert "permanently closed" in reopen_resp.json()["detail"]

    # 5. Check mock email provider received status update notification
    if hasattr(email_service.provider, "sent_emails"):
        emails = email_service.provider.sent_emails
        assert len(emails) >= 2
        assert any("Resolved" in e["subject"] for e in emails)
