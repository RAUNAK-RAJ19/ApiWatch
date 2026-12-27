from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Endpoint, EndpointCheck


def test_endpoint_and_checks_persist_and_delete_cascades(db_session: Session) -> None:
    endpoint = Endpoint(
        name="Persisted",
        url="https://example.com/",
        timeout_seconds=3,
        created_at=datetime.now(timezone.utc),
    )
    endpoint.checks.append(
        EndpointCheck(
            status="healthy",
            status_code=200,
            latency_ms=14.25,
            checked_at=datetime.now(timezone.utc),
        )
    )
    db_session.add(endpoint)
    db_session.commit()

    saved = db_session.scalar(select(Endpoint).where(Endpoint.name == "Persisted"))
    assert saved is not None
    assert saved.checks[0].status_code == 200

    db_session.delete(saved)
    db_session.commit()
    assert db_session.scalars(select(EndpointCheck)).all() == []
