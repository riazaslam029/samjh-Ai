from functools import lru_cache
import logging
import os
from pathlib import Path
import secrets
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("samajhai.config")
ROOT_ENV_PATH = Path(__file__).resolve().parents[3] / ".env"
IS_VERCEL = bool(os.environ.get("VERCEL"))


def _normalize_db_url(raw: str) -> str:
    url = (raw or "").strip()
    if not url:
        return "sqlite:////tmp/samajhai_dev.db" if IS_VERCEL else "sqlite:///./samajhai_dev.db"
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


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

    DATABASE_URL: str = ""
    POSTGRES_URL: str = ""

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    MAX_UPLOAD_SIZE_MB: int = 4 if IS_VERCEL else 25
    UPLOAD_DIR: str = "/tmp/samajhai_uploads" if IS_VERCEL else "./uploads"

    @property
    def database_env_source(self) -> tuple[str, str]:
        if self.DATABASE_URL.strip():
            return "DATABASE_URL", self.DATABASE_URL.strip()
        if self.POSTGRES_URL.strip():
            return "POSTGRES_URL", self.POSTGRES_URL.strip()
        for key in ("POSTGRES_URL_NON_POOLING", "NEON_DATABASE_URL", "STORAGE_DATABASE_URL", "STORAGE_POSTGRES_URL"):
            val = (os.environ.get(key) or "").strip()
            if val:
                return key, val
        for key, val in os.environ.items():
            if (key.endswith("_DATABASE_URL") or key.endswith("_POSTGRES_URL")) and (val or "").strip().startswith("postgres"):
                return key, val.strip()
        return "none_fallback_sqlite", ""

    @property
    def effective_database_url(self) -> str:
        _, raw = self.database_env_source
        return _normalize_db_url(raw)

    @property
    def effective_upload_dir(self) -> str:
        if IS_VERCEL and self.UPLOAD_DIR.startswith("./"):
            return "/tmp/samajhai_uploads"
        return self.UPLOAD_DIR

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        vercel_url = os.environ.get("VERCEL_URL")
        if vercel_url:
            origins.append(f"https://{vercel_url}")
        vercel_prod = os.environ.get("VERCEL_PROJECT_PRODUCTION_URL")
        if vercel_prod:
            origins.append(f"https://{vercel_prod}")
        return list(dict.fromkeys(origins))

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
