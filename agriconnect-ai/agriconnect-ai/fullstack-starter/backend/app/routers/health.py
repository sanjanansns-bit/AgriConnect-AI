"""GET /api/health - tells the frontend whether the backend and database are working."""
from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import settings
from app.core.database import check_database_connection

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check():
    db_ok, db_message = check_database_connection()
    return {
        "app": settings.APP_NAME,
        "backend": "ok",
        "database": "ok" if db_ok else "error",
        "database_message": db_message,
        "ai_mode": "llm" if settings.llm_enabled else "fallback (no API key set)",
        "demo_otp_mode": settings.DEMO_OTP_MODE,
        "server_time": datetime.now(timezone.utc).isoformat(),
    }
