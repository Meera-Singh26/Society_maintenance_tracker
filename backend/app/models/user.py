import enum
from sqlalchemy import Column, String, Enum as SQLEnum, DateTime
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import generate_uuid, utc_now

class UserRole(str, enum.Enum):
    RESIDENT = "resident"
    ADMIN = "admin"

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole, native_enum=False, length=20), default=UserRole.RESIDENT, nullable=False)
    flat_number = Column(String(50), nullable=True)
    phone_number = Column(String(30), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    complaints = relationship("Complaint", back_populates="resident", foreign_keys="Complaint.resident_id", cascade="all, delete-orphan")
    history_actions = relationship("ComplaintStatusHistory", back_populates="actor", foreign_keys="ComplaintStatusHistory.actor_id")
    notices = relationship("Notice", back_populates="author", foreign_keys="Notice.posted_by")

    def __repr__(self) -> str:
        return f"<User {self.email} ({self.role})>"
