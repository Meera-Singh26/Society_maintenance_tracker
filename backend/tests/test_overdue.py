from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from tests.conftest import TestingSessionLocal
from app.models.complaint import Complaint, ComplaintCategory, ComplaintPriority, ComplaintStatus
from app.models.complaint_history import ComplaintStatusHistory

@pytest.mark.asyncio
async def test_overdue_detection_and_admin_sorting(client: AsyncClient, admin_token: str, resident_token: str):
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    now = datetime.now(timezone.utc)

    # Directly insert two complaints in DB: one overdue (created 5 days ago), one fresh (created 1 hour ago)
    async with TestingSessionLocal() as db:
        overdue_c = Complaint(
            title="Old Pending Pipe Issue",
            category=ComplaintCategory.PLUMBING,
            description="Leaking pipe pending for 5 days.",
            status=ComplaintStatus.OPEN,
            priority=ComplaintPriority.LOW,
            resident_id="resident-uuid-5678",
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        )
        fresh_c = Complaint(
            title="Brand New High Priority Electrical Issue",
            category=ComplaintCategory.ELECTRICAL,
            description="Spark in meter box.",
            status=ComplaintStatus.OPEN,
            priority=ComplaintPriority.HIGH,
            resident_id="resident-uuid-5678",
            created_at=now - timedelta(hours=1),
            updated_at=now - timedelta(hours=1),
        )
        db.add_all([overdue_c, fresh_c])
        await db.flush()

        db.add(ComplaintStatusHistory(
            complaint_id=overdue_c.id,
            from_status=None,
            to_status=ComplaintStatus.OPEN,
            actor_id="resident-uuid-5678",
            created_at=now - timedelta(days=5),
        ))
        db.add(ComplaintStatusHistory(
            complaint_id=fresh_c.id,
            from_status=None,
            to_status=ComplaintStatus.OPEN,
            actor_id="resident-uuid-5678",
            created_at=now - timedelta(hours=1),
        ))
        await db.commit()

    # 1. Admin fetches all complaints
    all_resp = await client.get("/api/v1/complaints/", headers=admin_headers)
    assert all_resp.status_code == 200
    complaints = all_resp.json()

    # The overdue complaint must be the first item in the list despite having LOW priority!
    assert complaints[0]["title"] == "Old Pending Pipe Issue"
    assert complaints[0]["is_overdue"] is True
    assert complaints[1]["title"] == "Brand New High Priority Electrical Issue"
    assert complaints[1]["is_overdue"] is False

    # 2. Admin updates overdue threshold to 7 days
    setting_resp = await client.put(
        "/api/v1/settings/overdue-threshold",
        json={"value": "7", "description": "Extended threshold"},
        headers=admin_headers
    )
    assert setting_resp.status_code == 200
    assert setting_resp.json()["value"] == "7"

    # Re-fetch complaints: with 7-day threshold, the 5-day complaint is no longer overdue!
    re_resp = await client.get("/api/v1/complaints/", headers=admin_headers)
    re_complaints = re_resp.json()
    
    # Now High priority fresh complaint surfaces first since neither is overdue!
    assert re_complaints[0]["title"] == "Brand New High Priority Electrical Issue"
    assert re_complaints[0]["is_overdue"] is False
    assert re_complaints[1]["title"] == "Old Pending Pipe Issue"
    assert re_complaints[1]["is_overdue"] is False
