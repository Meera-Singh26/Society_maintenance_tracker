from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.complaint import UserSummary

class NoticeCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    body: str = Field(..., min_length=5)
    is_important: bool = False

class NoticeUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=255)
    body: Optional[str] = Field(None, min_length=5)
    is_important: Optional[bool] = None

class NoticeResponse(BaseModel):
    id: str
    title: str
    body: str
    is_important: bool
    posted_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    author: Optional[UserSummary] = None

    model_config = ConfigDict(from_attributes=True)
