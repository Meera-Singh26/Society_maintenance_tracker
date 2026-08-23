from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field
from app.models.complaint import ComplaintCategory, ComplaintPriority, ComplaintStatus
from app.models.user import UserRole

class UserSummary(BaseModel):
    id: str
    name: str
    email: str
    role: UserRole
    flat_number: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class ComplaintStatusHistoryResponse(BaseModel):
    id: str
    complaint_id: str
    from_status: Optional[ComplaintStatus] = None
    to_status: ComplaintStatus
    actor_id: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime
    actor: Optional[UserSummary] = None

    model_config = ConfigDict(from_attributes=True)

class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    category: ComplaintCategory
    description: str = Field(..., min_length=5)
    photo_url: Optional[str] = None

class ComplaintUpdateStatus(BaseModel):
    status: ComplaintStatus
    note: Optional[str] = Field(None, max_length=1000)

class ComplaintUpdatePriority(BaseModel):
    priority: ComplaintPriority

class ComplaintResponse(BaseModel):
    id: str
    title: str
    category: ComplaintCategory
    description: str
    photo_url: Optional[str] = None
    status: ComplaintStatus
    priority: ComplaintPriority
    resident_id: str
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    is_overdue: bool = False
    resident: Optional[UserSummary] = None
    status_history: List[ComplaintStatusHistoryResponse] = []

    model_config = ConfigDict(from_attributes=True)

class ComplaintFilterParams(BaseModel):
    category: Optional[ComplaintCategory] = None
    status: Optional[ComplaintStatus] = None
    priority: Optional[ComplaintPriority] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    is_overdue: Optional[bool] = None
    search: Optional[str] = None
