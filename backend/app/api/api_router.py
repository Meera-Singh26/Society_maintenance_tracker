from fastapi import APIRouter
from app.api.v1 import auth, complaints, dashboard, notices, settings, uploads

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(complaints.router, prefix="/complaints", tags=["Complaints"])
api_router.include_router(notices.router, prefix="/notices", tags=["Notice Board"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(settings.router, prefix="/settings", tags=["System Settings"])
api_router.include_router(uploads.router, prefix="/uploads", tags=["Uploads"])
