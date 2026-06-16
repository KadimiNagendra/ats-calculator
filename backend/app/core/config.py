from functools import lru_cache

from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ResumeIQ AI"
    environment: str = "local"
    api_v1_prefix: str = "/api/v1"
    secret_key: str = Field(default="change-me", min_length=8)
    access_token_expire_minutes: int = 60
    backend_cors_origins: list[AnyHttpUrl] | str = "http://localhost:5173"

    database_url: str = "postgresql+psycopg://resumeiq:resumeiq@localhost:5432/resumeiq"
    dynamodb_endpoint_url: str | None = None
    dynamodb_region: str = "us-east-1"
    dynamodb_resume_table: str = "resumeiq-resume-versions"

    bedrock_region: str = "us-east-1"
    bedrock_model_id: str = "amazon.nova-pro-v1:0"
    bedrock_api_key: str | None = None
    gemini_api_key: str | None = None
    gemini_model_id: str = "gemini-2.5-pro"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origins(self) -> list[str]:
        if isinstance(self.backend_cors_origins, str):
            return [origin.strip() for origin in self.backend_cors_origins.split(",") if origin.strip()]
        return [str(origin) for origin in self.backend_cors_origins]


@lru_cache
def get_settings() -> Settings:
    return Settings()
