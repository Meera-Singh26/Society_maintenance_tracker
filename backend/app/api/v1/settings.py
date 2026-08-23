from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_admin
from app.models.base import utc_now
from app.models.setting import Setting
from app.models.user import User
from app.schemas.setting import SettingResponse, SettingUpdate

router = APIRouter()

@router.get("/overdue-threshold", response_model=SettingResponse)
async def get_overdue_threshold(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Admin reads overdue threshold configuration."""
    stmt = select(Setting).where(Setting.key == "overdue_threshold_days")
    result = await db.execute(stmt)
    setting = result.scalar_one_or_none()

    if not setting:
        # Create default record
        setting = Setting(
            key="overdue_threshold_days",
            value=str(settings.DEFAULT_OVERDUE_DAYS),
            description="Number of days an Open complaint can remain before being marked overdue.",
        )
        db.add(setting)
        await db.commit()
        await db.refresh(setting)

    return setting

@router.put("/overdue-threshold", response_model=SettingResponse)
async def update_overdue_threshold(
    setting_in: SettingUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Admin updates overdue threshold (e.g. 3, 5, 7 days)."""
    try:
        val = int(setting_in.value)
        if val < 1:
            raise ValueError()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Threshold days must be a positive integer >= 1."
        )

    stmt = select(Setting).where(Setting.key == "overdue_threshold_days")
    result = await db.execute(stmt)
    setting = result.scalar_one_or_none()

    if not setting:
        setting = Setting(
            key="overdue_threshold_days",
            value=str(val),
            description=setting_in.description or "Number of days an Open complaint can remain before being marked overdue.",
        )
        db.add(setting)
    else:
        setting.value = str(val)
        if setting_in.description:
            setting.description = setting_in.description
        setting.updated_at = utc_now()

    await db.commit()
    await db.refresh(setting)
    return setting
