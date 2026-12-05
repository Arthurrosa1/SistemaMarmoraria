from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./marmorix.db"
    secret_key: str = "troque-esta-chave-em-producao-use-pelo-menos-32-bytes"
    access_token_expire_minutes: int = 60 * 12
    cors_origins: str = "http://localhost:5173"
    upload_dir: Path = Path("./uploads")
    max_upload_mb: int = 10

    admin_email: str = "admin@marmorix.com.br"
    admin_password: str = "admin123"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
