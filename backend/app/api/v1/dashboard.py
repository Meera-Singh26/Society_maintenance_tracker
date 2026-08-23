from typing import Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_admin, get_overdue_threshold_days
from app.models.complaint import Complaint, ComplaintCategory, ComplaintStatus
from app.models.notice import Notice
from app.models.user import User, UserRole
from app.schemas.dashboard import CategoryCount, DashboardStatsResponse, StatusCount

router = APIRouter()

@router.get("/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Admin dashboard summary metrics, breakdowns by status and category, and overdue counts."""
    threshold_days = await get_overdue_threshold_days(db)

    complaints_stmt = select(Complaint)
    complaints_res = await db.execute(complaints_stmt)
    all_complaints = complaints_res.scalars().all()

    total_complaints = len(all_complaints)
    open_complaints = 0
    in_progress_complaints = 0
    resolved_complaints = 0
    overdue_complaints = 0

    category_counts: Dict[str, int] = {cat.value: 0 for cat in ComplaintCategory}
    status_counts: Dict[str, int] = {
        ComplaintStatus.OPEN.value: 0,
        ComplaintStatus.IN_PROGRESS.value: 0,
        ComplaintStatus.RESOLVED.value: 0,
    }

    for c in all_complaints:
        category_val = c.category.value if hasattr(c.category, "value") else str(c.category)
        category_counts[category_val] = category_counts.get(category_val, 0) + 1

        status_val = c.status.value if hasattr(c.status, "value") else str(c.status)
        status_counts[status_val] = status_counts.get(status_val, 0) + 1

        if c.status == ComplaintStatus.OPEN:
            open_complaints += 1
            if c.compute_is_overdue(threshold_days):
                overdue_complaints += 1
        elif c.status == ComplaintStatus.IN_PROGRESS:
            in_progress_complaints += 1
        elif c.status == ComplaintStatus.RESOLVED:
            resolved_complaints += 1

    resident_count_stmt = select(func.count(User.id)).where(User.role == UserRole.RESIDENT)
    resident_count_res = await db.execute(resident_count_stmt)
    total_residents = resident_count_res.scalar() or 0

    notices_count_stmt = select(func.count(Notice.id))
    notices_count_res = await db.execute(notices_count_stmt)
    total_notices = notices_count_res.scalar() or 0

    by_status = [StatusCount(status=k, count=v) for k, v in status_counts.items()]
    by_category = [CategoryCount(category=k, count=v) for k, v in category_counts.items()]

    return DashboardStatsResponse(
        total_complaints=total_complaints,
        open_complaints=open_complaints,
        in_progress_complaints=in_progress_complaints,
        resolved_complaints=resolved_complaints,
        overdue_complaints=overdue_complaints,
        total_residents=total_residents,
        total_notices=total_notices,
        by_status=by_status,
        by_category=by_category,
        overdue_threshold_days=threshold_days,
    )
