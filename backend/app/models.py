from datetime import datetime
from uuid import uuid4

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def new_id() -> str:
    return str(uuid4())


class Endpoint(Base):
    __tablename__ = "endpoints"
    __table_args__ = (
        CheckConstraint("timeout_seconds > 0 AND timeout_seconds <= 60", name="ck_endpoints_timeout"),
        Index("ix_endpoints_created_at", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    url: Mapped[str] = mapped_column(Text, nullable=False)
    timeout_seconds: Mapped[float] = mapped_column(Float, nullable=False, default=5.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    checks: Mapped[list["EndpointCheck"]] = relationship(
        back_populates="endpoint",
        cascade="all, delete-orphan",
        order_by="EndpointCheck.checked_at.desc()",
    )


class EndpointCheck(Base):
    __tablename__ = "endpoint_checks"
    __table_args__ = (
        CheckConstraint("status IN ('healthy', 'unhealthy')", name="ck_endpoint_checks_status"),
        Index("ix_endpoint_checks_endpoint_checked", "endpoint_id", "checked_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    endpoint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("endpoints.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    status_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latency_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    endpoint: Mapped[Endpoint] = relationship(back_populates="checks")
