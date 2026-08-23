from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from app.models.user import UserRole

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    flat_number: Optional[str] = Field(None, max_length=50)
    phone_number: Optional[str] = Field(None, max_length=30)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    exp: Optional[int] = None

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: UserRole
    flat_number: Optional[str] = None
    phone_number: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
