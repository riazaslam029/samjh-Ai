from functools import lru_cache
import logging
from pathlib import Path
import secrets
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("samajhai.config")
ROOT_ENV_PATH = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT_ENV_PATH), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "Samajhai"
    APP_ENV: str = "development"
    SECRET_KEY: str = ""
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    DATABASE_URL: str = "sqlite:///./samajhai_dev.db"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    MAX_UPLOAD_SIZE_MB: int = 25
    UPLOAD_DIR: str = "./uploads"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def effective_secret_key(self) -> str:
        if self.SECRET_KEY and len(self.SECRET_KEY) >= 16:
            return self.SECRET_KEY
        if self.APP_ENV == "production":
            raise RuntimeError("SECRET_KEY must be set and >= 16 characters in production.")
        return _DEV_EPHEMERAL_SECRET

    @property
    def ai_provider_configured(self) -> bool:
        return bool(self.GEMINI_API_KEY and self.GEMINI_API_KEY.strip())


_DEV_EPHEMERAL_SECRET = secrets.token_hex(32)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if not settings.SECRET_KEY and settings.APP_ENV != "production":
        logger.warning("SECRET_KEY not configured; using ephemeral development key.")
    return settings
