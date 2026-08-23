from sqlalchemy import Column, String, Text, DateTime
from app.core.database import Base
from app.models.base import utc_now

class Setting(Base):
    __tablename__ = "system_settings"

    key = Column(String(100), primary_key=True, index=True)
    value = Column(Text, nullable=False)
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    def __repr__(self) -> str:
        return f"<Setting {self.key}={self.value}>"
