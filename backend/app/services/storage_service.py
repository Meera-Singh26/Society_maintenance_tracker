import os
import uuid
import aiofiles
from fastapi import HTTPException, UploadFile, status
from app.core.config import settings

class StorageService:
    def __init__(self):
        self.upload_dir = settings.UPLOAD_DIR
        os.makedirs(self.upload_dir, exist_ok=True)

    async def save_photo(self, file: UploadFile) -> str:
        """Validates and saves uploaded photo, returning accessible URL."""
        if not file.content_type or file.content_type not in settings.ALLOWED_IMAGE_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type '{file.content_type}'. Allowed types: {', '.join(settings.ALLOWED_IMAGE_TYPES)}"
            )

        # Read contents and validate size
        contents = await file.read()
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if len(contents) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB."
            )

        # Determine file extension
        ext = os.path.splitext(file.filename or "")[1].lower()
        if not ext:
            if file.content_type == "image/jpeg":
                ext = ".jpg"
            elif file.content_type == "image/png":
                ext = ".png"
            elif file.content_type == "image/webp":
                ext = ".webp"
            else:
                ext = ".jpg"

        unique_filename = f"{uuid.uuid4()}{ext}"
        destination_path = os.path.join(self.upload_dir, unique_filename)

        async with aiofiles.open(destination_path, "wb") as f:
            await f.write(contents)

        # Return accessible path
        return f"/uploads/{unique_filename}"

storage_service = StorageService()
