from fastapi import APIRouter, Depends, File, UploadFile
from app.core.dependencies import get_current_user
from app.models.user import User
from app.services.storage_service import storage_service

router = APIRouter()

@router.post("/photo")
async def upload_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Uploads a complaint photo and returns its stored URL."""
    file_url = await storage_service.save_photo(file)
    return {
        "url": file_url,
        "filename": file.filename,
        "content_type": file.content_type,
    }
