from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./sproutshield.db"
    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expiration_hours: int = 168  # 1 week
    cors_origins: str = "http://localhost:3000"
    llm_enabled: bool = False
    llm_base_url: str = "http://localhost:4000"
    llm_model: str = "ollama/llama3.2"
    llm_api_key: str = "sk-sproutshield-local"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
