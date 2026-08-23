from typing import List
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_admin, get_current_user
from app.models.notice import Notice
from app.models.user import User, UserRole
from app.schemas.notice import NoticeCreate, NoticeResponse, NoticeUpdate
from app.services.email_service import email_service

router = APIRouter()

@router.post("/", response_model=NoticeResponse, status_code=status.HTTP_201_CREATED)
async def create_notice(
    notice_in: NoticeCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Admin creates a new notice. If marked important, residents are asynchronously notified via email."""
    notice = Notice(
        title=notice_in.title.strip(),
        body=notice_in.body.strip(),
        is_important=notice_in.is_important,
        posted_by=current_admin.id,
    )
    db.add(notice)
    await db.commit()

    # Reload with author
    stmt = select(Notice).options(selectinload(Notice.author)).where(Notice.id == notice.id)
    result = await db.execute(stmt)
    notice = result.scalar_one()

    # If important, send async email broadcast to all active residents
    if notice.is_important:
        user_stmt = select(User.email).where(User.role == UserRole.RESIDENT)
        user_res = await db.execute(user_stmt)
        resident_emails = [email for email in user_res.scalars().all() if email]

        if resident_emails:
            background_tasks.add_task(
                email_service.send_important_notice_notification,
                resident_emails=resident_emails,
                notice_title=notice.title,
                notice_body=notice.body,
            )

    return notice

@router.get("/", response_model=List[NoticeResponse])
async def get_notices(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """View all notices. Important notices are pinned to the top."""
    stmt = (
        select(Notice)
        .options(selectinload(Notice.author))
        .order_by(desc(Notice.is_important), desc(Notice.created_at))
    )
    result = await db.execute(stmt)
    notices = result.scalars().all()
    return notices

@router.delete("/{notice_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notice(
    notice_id: str,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Admin deletes a notice."""
    stmt = select(Notice).where(Notice.id == notice_id)
    result = await db.execute(stmt)
    notice = result.scalar_one_or_none()

    if not notice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notice not found."
        )

    await db.delete(notice)
    await db.commit()
    return None
