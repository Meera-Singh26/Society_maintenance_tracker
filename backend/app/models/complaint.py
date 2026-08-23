import enum
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Enum as SQLEnum, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import generate_uuid, utc_now

class ComplaintCategory(str, enum.Enum):
    PLUMBING = "Plumbing"
    ELECTRICAL = "Electrical"
    ELEVATOR = "Elevator"
    CARPENTRY = "Carpentry"
    COMMON_AREA = "Common Area"
    SANITATION = "Sanitation"
    SECURITY = "Security"
    OTHERS = "Others"

class ComplaintStatus(str, enum.Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"

class ComplaintPriority(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"

class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    title = Column(String(200), nullable=False)
    category = Column(SQLEnum(ComplaintCategory, native_enum=False, length=50), nullable=False, index=True)
    description = Column(Text, nullable=False)
    photo_url = Column(String(500), nullable=True)
    status = Column(SQLEnum(ComplaintStatus, native_enum=False, length=30), default=ComplaintStatus.OPEN, nullable=False, index=True)
    priority = Column(SQLEnum(ComplaintPriority, native_enum=False, length=20), default=ComplaintPriority.MEDIUM, nullable=False, index=True)
    resident_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    resident = relationship("User", back_populates="complaints", foreign_keys=[resident_id])
    status_history = relationship(
        "ComplaintStatusHistory",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintStatusHistory.created_at.asc()"
    )

    def compute_is_overdue(self, threshold_days: int) -> bool:
        """Determines if the complaint is overdue based on threshold."""
        if self.status != ComplaintStatus.OPEN:
            return False
        now = datetime.now(timezone.utc)
        created = self.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        delta_days = (now - created).total_seconds() / 86400.0
        return delta_days >= threshold_days

    def __repr__(self) -> str:
        return f"<Complaint {self.id}: {self.title} [{self.status}]>"
