import os
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Database
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/roam"

    # Supabase
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    # Firebase Admin
    firebase_project_id: str = ""
    firebase_private_key: str = ""
    firebase_client_email: str = ""

    # Groq
    groq_api_key: str = ""

    # Google
    google_maps_api_key: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""

    # Resend
    resend_api_key: str = ""
    resend_from_email: str = "invites@roam.app"

    # App
    auth_enabled: bool = True
    environment: str = "development"


@lru_cache
def get_settings() -> Settings:
    return Settings()
