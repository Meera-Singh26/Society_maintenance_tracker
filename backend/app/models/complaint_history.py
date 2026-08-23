from sqlalchemy import Column, String, Text, Enum as SQLEnum, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import generate_uuid, utc_now
from app.models.complaint import ComplaintStatus

class ComplaintStatusHistory(Base):
    __tablename__ = "complaint_status_history"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    complaint_id = Column(String(36), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = Column(SQLEnum(ComplaintStatus, native_enum=False, length=30), nullable=True)
    to_status = Column(SQLEnum(ComplaintStatus, native_enum=False, length=30), nullable=False)
    actor_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)

    # Relationships
    complaint = relationship("Complaint", back_populates="status_history", foreign_keys=[complaint_id])
    actor = relationship("User", back_populates="history_actions", foreign_keys=[actor_id])

    def __repr__(self) -> str:
        return f"<ComplaintStatusHistory {self.complaint_id}: {self.from_status} -> {self.to_status}>"
