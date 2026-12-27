from datetime import datetime
from typing import Literal

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, field_validator


class EndpointCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    url: AnyHttpUrl
    timeout_seconds: float = Field(default=5.0, gt=0, le=60)

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be blank")
        return value


class CheckResponse(BaseModel):
    status: Literal["healthy", "unhealthy"]
    status_code: int | None
    latency_ms: float | None
    checked_at: datetime
    error: str | None

    model_config = ConfigDict(from_attributes=True)


class EndpointResponse(BaseModel):
    id: str
    name: str
    url: str
    timeout_seconds: float

    model_config = ConfigDict(from_attributes=True)


class EndpointListItem(BaseModel):
    id: str
    name: str
    url: str
    status: Literal["healthy", "unhealthy"] | None = None
    latency_ms: float | None = None
    last_checked_at: datetime | None = None


class EndpointDetail(EndpointResponse):
    latest_check: CheckResponse | None = None


class DeleteResponse(BaseModel):
    deleted: bool


class HealthResponse(BaseModel):
    status: Literal["healthy", "unhealthy"]
    database: Literal["connected", "unavailable"]
