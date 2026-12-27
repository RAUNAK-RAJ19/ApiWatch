import logging
import time
from datetime import datetime, timezone
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.limiter import limiter
from app.models import Endpoint, EndpointCheck
from app.schemas import (
    CheckResponse,
    DeleteResponse,
    EndpointCreate,
    EndpointDetail,
    EndpointListItem,
    EndpointResponse,
    HealthResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")
DbSession = Annotated[Session, Depends(get_db)]


async def check_url(url: str, timeout_seconds: float) -> tuple[int | None, float, str | None]:
    started = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=timeout_seconds, follow_redirects=False) as client:
            async with client.stream("GET", url) as result:
                status_code = result.status_code
        elapsed = round((time.perf_counter() - started) * 1000, 2)
        return status_code, elapsed, None
    except httpx.TimeoutException:
        elapsed = round((time.perf_counter() - started) * 1000, 2)
        return None, elapsed, "Health check timed out"
    except httpx.RequestError as exc:
        elapsed = round((time.perf_counter() - started) * 1000, 2)
        logger.info("Endpoint check request failed (%s)", type(exc).__name__)
        return None, elapsed, "Unable to connect to endpoint"


def get_endpoint(db: Session, endpoint_id: str) -> Endpoint:
    endpoint = db.scalar(
        select(Endpoint)
        .options(selectinload(Endpoint.checks))
        .execution_options(populate_existing=True)
        .where(Endpoint.id == endpoint_id)
    )
    if endpoint is None:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    return endpoint


@router.get("/health", response_model=HealthResponse)
@limiter.limit("120/minute")
def health(request: Request, response: Response, db: DbSession) -> HealthResponse:
    try:
        db.execute(select(1))
        return HealthResponse(status="healthy", database="connected")
    except Exception as exc:
        logger.exception("Database health check failed")
        raise HTTPException(status_code=503, detail="Database unavailable") from exc


@router.post(
    "/endpoints",
    response_model=EndpointResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("30/minute")
def register_endpoint(
    request: Request,
    response: Response,
    payload: EndpointCreate,
    db: DbSession,
) -> Endpoint:
    endpoint = Endpoint(
        name=payload.name,
        url=str(payload.url),
        timeout_seconds=payload.timeout_seconds,
        created_at=datetime.now(timezone.utc),
    )
    try:
        db.add(endpoint)
        db.commit()
        db.refresh(endpoint)
        return endpoint
    except Exception as exc:
        db.rollback()
        logger.exception("Endpoint registration failed")
        raise HTTPException(status_code=500, detail="Unable to register endpoint") from exc


@router.get("/endpoints", response_model=list[EndpointListItem])
@limiter.limit("120/minute")
def list_endpoints(request: Request, response: Response, db: DbSession) -> list[EndpointListItem]:
    endpoints = db.scalars(
        select(Endpoint)
        .options(selectinload(Endpoint.checks))
        .execution_options(populate_existing=True)
        .order_by(Endpoint.created_at.desc())
    ).all()
    return [
        EndpointListItem(
            id=endpoint.id,
            name=endpoint.name,
            url=endpoint.url,
            timeout_seconds=endpoint.timeout_seconds,
            status=endpoint.checks[0].status if endpoint.checks else None,
            latency_ms=endpoint.checks[0].latency_ms if endpoint.checks else None,
            last_checked_at=endpoint.checks[0].checked_at if endpoint.checks else None,
        )
        for endpoint in endpoints
    ]


@router.get("/endpoints/{endpoint_id}", response_model=EndpointDetail)
@limiter.limit("120/minute")
def endpoint_detail(
    endpoint_id: str,
    request: Request,
    response: Response,
    db: DbSession,
) -> EndpointDetail:
    endpoint = get_endpoint(db, endpoint_id)
    return EndpointDetail(
        id=endpoint.id,
        name=endpoint.name,
        url=endpoint.url,
        timeout_seconds=endpoint.timeout_seconds,
        latest_check=endpoint.checks[0] if endpoint.checks else None,
    )


@router.delete("/endpoints/{endpoint_id}", response_model=DeleteResponse)
@limiter.limit("30/minute")
def delete_endpoint(
    endpoint_id: str,
    request: Request,
    response: Response,
    db: DbSession,
) -> DeleteResponse:
    endpoint = get_endpoint(db, endpoint_id)
    try:
        db.delete(endpoint)
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.exception("Endpoint deletion failed")
        raise HTTPException(status_code=500, detail="Unable to delete endpoint") from exc
    return DeleteResponse(deleted=True)


@router.post(
    "/endpoints/{endpoint_id}/check",
    response_model=CheckResponse,
    responses={504: {"description": "Health check timed out"}},
)
@limiter.limit("20/minute")
async def run_check(
    endpoint_id: str,
    request: Request,
    db: DbSession,
    response: Response,
) -> CheckResponse:
    endpoint = get_endpoint(db, endpoint_id)
    try:
        status_code, latency_ms, error = await check_url(endpoint.url, endpoint.timeout_seconds)
        check_status = "healthy" if status_code is not None and 200 <= status_code < 300 else "unhealthy"
        check = EndpointCheck(
            endpoint_id=endpoint.id,
            status=check_status,
            status_code=status_code,
            latency_ms=latency_ms,
            checked_at=datetime.now(timezone.utc),
            error=error,
        )
        db.add(check)
        db.commit()
        db.refresh(check)
    except Exception as exc:
        db.rollback()
        logger.exception("Endpoint health check failed")
        raise HTTPException(status_code=500, detail="Unable to save health check") from exc

    if error == "Health check timed out":
        response.status_code = status.HTTP_504_GATEWAY_TIMEOUT
    return CheckResponse.model_validate(check)
