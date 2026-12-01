"""
Application settings.

All secret or machine-specific values are read from the `.env` file, so the code
itself never contains passwords or API keys.
"""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    APP_NAME: str = "AgriConnect AI"
    ENVIRONMENT: str = "development"

    # Database
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "agriconnect_user"
    DB_PASSWORD: str = ""
    DB_NAME: str = "agriconnect_db"

    # Security
    JWT_SECRET_KEY: str = "dev-only-secret-change-me"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Frontend
    FRONTEND_URL: str = "http://localhost:5173"

    # Features
    DEMO_OTP_MODE: bool = True

    # AI
    LLM_PROVIDER: str = "anthropic"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = ""

    # Market data
    DATA_GOV_API_KEY: str = ""

    # Uploads
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_MB: int = 5

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def database_url(self) -> URL:
        """Builds the MySQL connection URL safely (handles special characters in passwords)."""
        return URL.create(
            drivername="mysql+pymysql",
            username=self.DB_USER,
            password=self.DB_PASSWORD,
            host=self.DB_HOST,
            port=self.DB_PORT,
            database=self.DB_NAME,
            query={"charset": "utf8mb4"},  # utf8mb4 = supports Kannada, Hindi and emoji
        )

    @property
    def cors_origins(self) -> list[str]:
        origins = {self.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"}
        return sorted(origins)

    @property
    def llm_enabled(self) -> bool:
        return bool(self.LLM_API_KEY.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
