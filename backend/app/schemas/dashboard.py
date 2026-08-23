from typing import Dict, List
from pydantic import BaseModel

class StatusCount(BaseModel):
    status: str
    count: int

class CategoryCount(BaseModel):
    category: str
    count: int

class DashboardStatsResponse(BaseModel):
    total_complaints: int
    open_complaints: int
    in_progress_complaints: int
    resolved_complaints: int
    overdue_complaints: int
    total_residents: int
    total_notices: int
    by_status: List[StatusCount]
    by_category: List[CategoryCount]
    overdue_threshold_days: int
