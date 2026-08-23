from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import (
    get_current_admin,
    get_current_active_resident,
    get_current_user,
    get_overdue_threshold_days,
)
from app.models.base import utc_now
from app.models.complaint import Complaint, ComplaintCategory, ComplaintPriority, ComplaintStatus
from app.models.complaint_history import ComplaintStatusHistory
from app.models.user import User, UserRole
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintStatusHistoryResponse,
    ComplaintUpdatePriority,
    ComplaintUpdateStatus,
    UserSummary,
)
from app.services.email_service import email_service

router = APIRouter()

def enrich_complaint_response(complaint: Complaint, threshold_days: int) -> ComplaintResponse:
    """Enriches a complaint model with dynamically computed is_overdue and serializes."""
    is_overdue = complaint.compute_is_overdue(threshold_days)
    
    # Sort history chronological
    sorted_history = sorted(complaint.status_history, key=lambda h: h.created_at) if complaint.status_history else []
    
    return ComplaintResponse(
        id=complaint.id,
        title=complaint.title,
        category=complaint.category,
        description=complaint.description,
        photo_url=complaint.photo_url,
        status=complaint.status,
        priority=complaint.priority,
        resident_id=complaint.resident_id,
        created_at=complaint.created_at,
        updated_at=complaint.updated_at,
        resolved_at=complaint.resolved_at,
        is_overdue=is_overdue,
        resident=UserSummary.model_validate(complaint.resident) if complaint.resident else None,
        status_history=[ComplaintStatusHistoryResponse.model_validate(h) for h in sorted_history],
    )

@router.post("/", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
async def raise_complaint(
    complaint_in: ComplaintCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resident raises a new maintenance complaint."""
    complaint = Complaint(
        title=complaint_in.title.strip(),
        category=complaint_in.category,
        description=complaint_in.description.strip(),
        photo_url=complaint_in.photo_url,
        status=ComplaintStatus.OPEN,
        priority=ComplaintPriority.MEDIUM,
        resident_id=current_user.id,
    )
    db.add(complaint)
    await db.flush()

    # Automatically record initial status in history
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        from_status=None,
        to_status=ComplaintStatus.OPEN,
        actor_id=current_user.id,
        note="Complaint raised by resident.",
    )
    db.add(history)
    await db.commit()

    # Reload complaint with relationships
    stmt = (
        select(Complaint)
        .execution_options(populate_existing=True)
        .options(
            selectinload(Complaint.resident),
            selectinload(Complaint.status_history).selectinload(ComplaintStatusHistory.actor),
        )
        .where(Complaint.id == complaint.id)
    )
    result = await db.execute(stmt)
    complaint = result.scalar_one()

    threshold_days = await get_overdue_threshold_days(db)
    return enrich_complaint_response(complaint, threshold_days)

@router.get("/my", response_model=List[ComplaintResponse])
async def get_my_complaints(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resident views all their filed complaints with full status history."""
    stmt = (
        select(Complaint)
        .execution_options(populate_existing=True)
        .options(
            selectinload(Complaint.resident),
            selectinload(Complaint.status_history).selectinload(ComplaintStatusHistory.actor),
        )
        .where(Complaint.resident_id == current_user.id)
        .order_by(desc(Complaint.created_at))
    )
    result = await db.execute(stmt)
    complaints = result.scalars().all()

    threshold_days = await get_overdue_threshold_days(db)
    return [enrich_complaint_response(c, threshold_days) for c in complaints]

@router.get("/", response_model=List[ComplaintResponse])
async def get_all_complaints(
    category: Optional[ComplaintCategory] = Query(None),
    status: Optional[ComplaintStatus] = Query(None),
    priority: Optional[ComplaintPriority] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    is_overdue_only: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """
    Admin views all complaints with filtering.
    Overdue complaints automatically surface at the top.
    """
    stmt = (
        select(Complaint)
        .execution_options(populate_existing=True)
        .options(
            selectinload(Complaint.resident),
            selectinload(Complaint.status_history).selectinload(ComplaintStatusHistory.actor),
        )
    )

    if category:
        stmt = stmt.where(Complaint.category == category)
    if status:
        stmt = stmt.where(Complaint.status == status)
    if priority:
        stmt = stmt.where(Complaint.priority == priority)
    if start_date:
        stmt = stmt.where(Complaint.created_at >= start_date)
    if end_date:
        stmt = stmt.where(Complaint.created_at <= end_date)
    if search:
        search_pattern = f"%{search.strip()}%"
        stmt = stmt.join(Complaint.resident).where(
            or_(
                Complaint.title.ilike(search_pattern),
                Complaint.description.ilike(search_pattern),
                User.name.ilike(search_pattern),
                User.flat_number.ilike(search_pattern),
            )
        )

    result = await db.execute(stmt)
    complaints = result.scalars().all()

    threshold_days = await get_overdue_threshold_days(db)
    enriched = [enrich_complaint_response(c, threshold_days) for c in complaints]

    # Filter by overdue if explicitly requested
    if is_overdue_only is not None:
        enriched = [c for c in enriched if c.is_overdue == is_overdue_only]

    # Priority weight mapping for sorting
    priority_weights = {
        ComplaintPriority.HIGH: 3,
        ComplaintPriority.MEDIUM: 2,
        ComplaintPriority.LOW: 1,
    }

    # Sort: Overdue first (True before False), then Priority High > Med > Low, then newest first
    enriched.sort(
        key=lambda c: (
            1 if c.is_overdue else 0,
            priority_weights.get(c.priority, 0),
            c.created_at.timestamp() if c.created_at else 0
        ),
        reverse=True
    )

    return enriched

@router.get("/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint_detail(
    complaint_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """View detailed complaint with complete status history."""
    stmt = (
        select(Complaint)
        .execution_options(populate_existing=True)
        .options(
            selectinload(Complaint.resident),
            selectinload(Complaint.status_history).selectinload(ComplaintStatusHistory.actor),
        )
        .where(Complaint.id == complaint_id)
    )
    result = await db.execute(stmt)
    complaint = result.scalar_one_or_none()

    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found."
        )

    if current_user.role != UserRole.ADMIN and complaint.resident_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: You can only view your own complaints."
        )

    threshold_days = await get_overdue_threshold_days(db)
    return enrich_complaint_response(complaint, threshold_days)

@router.patch("/{complaint_id}/status", response_model=ComplaintResponse)
async def update_complaint_status(
    complaint_id: str,
    status_in: ComplaintUpdateStatus,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """
    Admin updates complaint lifecycle status (Open -> In Progress -> Resolved).
    Records history transition with actor and notes, and triggers async email notification.
    """
    stmt = (
        select(Complaint)
        .execution_options(populate_existing=True)
        .options(
            selectinload(Complaint.resident),
            selectinload(Complaint.status_history).selectinload(ComplaintStatusHistory.actor),
        )
        .where(Complaint.id == complaint_id)
    )
    result = await db.execute(stmt)
    complaint = result.scalar_one_or_none()

    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found."
        )

    # Spec requirement: Once Resolved, complaint is closed
    if complaint.status == ComplaintStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This complaint is marked as Resolved and is permanently closed. Status cannot be modified."
        )

    old_status = complaint.status
    new_status = status_in.status

    if old_status == new_status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Complaint is already in '{new_status}' status."
        )

    # Update complaint
    complaint.status = new_status
    complaint.updated_at = utc_now()
    if new_status == ComplaintStatus.RESOLVED:
        complaint.resolved_at = utc_now()

    # Record status transition history
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=new_status,
        actor_id=current_admin.id,
        note=status_in.note.strip() if status_in.note else None,
        created_at=utc_now(),
    )
    db.add(history)
    await db.commit()

    # Refresh complaint data with updated history
    result = await db.execute(stmt)
    complaint = result.scalar_one()

    # Asynchronously dispatch email to resident
    if complaint.resident and complaint.resident.email:
        background_tasks.add_task(
            email_service.send_status_update_notification,
            resident_email=complaint.resident.email,
            resident_name=complaint.resident.name,
            complaint_title=complaint.title,
            from_status=old_status.value if old_status else None,
            to_status=new_status.value,
            note=status_in.note,
        )

    threshold_days = await get_overdue_threshold_days(db)
    return enrich_complaint_response(complaint, threshold_days)

@router.patch("/{complaint_id}/priority", response_model=ComplaintResponse)
async def update_complaint_priority(
    complaint_id: str,
    priority_in: ComplaintUpdatePriority,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Admin sets/updates complaint priority (Low, Medium, High)."""
    stmt = (
        select(Complaint)
        .execution_options(populate_existing=True)
        .options(
            selectinload(Complaint.resident),
            selectinload(Complaint.status_history).selectinload(ComplaintStatusHistory.actor),
        )
        .where(Complaint.id == complaint_id)
    )
    result = await db.execute(stmt)
    complaint = result.scalar_one_or_none()

    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found."
        )

    complaint.priority = priority_in.priority
    complaint.updated_at = utc_now()
    await db.commit()

    result = await db.execute(stmt)
    complaint = result.scalar_one()

    threshold_days = await get_overdue_threshold_days(db)
    return enrich_complaint_response(complaint, threshold_days)
