from time import perf_counter
from typing import Any

from prometheus_client import Counter, Histogram
from starlette.types import ASGIApp, Message, Receive, Scope, Send


request_count = Counter(
    "apiwatch_http_requests_total",
    "Total HTTP requests handled by APIWatch.",
    ("method", "route", "status"),
)
request_duration = Histogram(
    "apiwatch_http_request_duration_seconds",
    "HTTP request duration in seconds.",
    ("method", "route"),
)


class HttpMetricsMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["path"] == "/metrics":
            await self.app(scope, receive, send)
            return

        started = perf_counter()
        status_code = 500

        async def capture_status(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, capture_status)
        finally:
            route: Any = scope.get("route")
            route_path = getattr(route, "path", "unmatched")
            method = scope["method"]
            request_count.labels(method, route_path, str(status_code)).inc()
            request_duration.labels(method, route_path).observe(perf_counter() - started)
