# Project Plan

**Status**: Integrated
**Created**: 2026-12-27
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build APIWatch, a responsive endpoint monitoring dashboard that registers and manages HTTP endpoints, summarizes their latest status, and lets users trigger manual health checks.

**App Type**: SPA + API

**API Login**: No

**Mode**: NEW

**Deployment Plan**: Provider-neutral Docker Compose production stack with PostgreSQL, Caddy-managed HTTPS, Redis-backed API rate limits, Prometheus metrics, and PostgreSQL backup support. See `docs/production.md`; requires a real domain, DNS, and deployment secrets.

---

## 2. Backend - FastAPI

| Component | Technology |
|-----------|------------|
| **Language** | Python |
| **Runtime** | CPython |
| **Framework** | FastAPI |
| **Package Manager** | pip |
| **Test Runner** | pytest |
| **Mocking Library** | unittest.mock |
| **Test Command** | python -m pytest |
| **Orchestration** | docker-compose |

The backend exposes validated REST endpoints, persists endpoints and their latest check results with SQLAlchemy and SQLite, and performs bounded HTTPX health checks. It includes explicit CORS for `http://localhost:5173`, robust HTTP and validation errors, and automated API and persistence tests.

---

## 3. Frontend - Web App

| Component | Technology |
|-----------|------------|
| **Language** | TypeScript |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

The frontend uses Axios to connect to the live FastAPI backend and presents endpoint registration, status summaries, manual health checks, and actionable loading, empty, success, and error states.

---

## 4. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| SQLite | Persist endpoints and latest health-check results | DATABASE_URL | sqlite:///./apiwatch.db | Essential |

---

## 5. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Python | backend | ❓ | CPython 3.11 or newer |
| pip | backend | ❓ | Compatible with the selected CPython |
| Node.js | frontend | ❓ | Current supported Node.js release |
| npm | frontend | ❓ | Bundled with Node.js |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Chrome or Edge | frontend | ❓ | Browser version unavailable |
| ms-python.python | backend | ❓ | VS Code extension |
| ms-python.debugpy | backend | ❓ | VS Code extension |

---

## 6. Design System & UI

**Component Library**: Fluent UI v9
**Style Direction**: A modern, data-dense operations console with cool blue primary actions, restrained cyan accents, subtle elevations, compact 10px corners, and highly scannable endpoint status information.
**Typography**: Segoe UI Variable, system-ui

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#2563EB` | Register endpoint, refresh, active navigation, and primary status actions |
| `accent`  | `#0891B2` | Health indicators, live-sync accents, and secondary emphasis |
| `surface` | `#F5F7FB` | Dashboard page and low-emphasis panel backgrounds |
| `text`    | `#172033` | Endpoint names, labels, titles, and body text |
| `muted`   | `#64748B` | URLs, timestamps, captions, and secondary metadata |
| `border`  | `#DCE3EE` | Table separators, card borders, inputs, and dividers |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Dashboard | `/` | Summarize endpoint health and provide registration and manual check actions | header, nav, hero, grid, table, action-bar |
| Endpoint Detail | `/endpoints/:id` | Review one endpoint configuration and its latest health result | header, nav, two-column(form+main), actions |

### Sample Content

Dashboard — Endpoints:
| Endpoint | URL | Status | Last Check | Latency |
|----------|-----|--------|------------|---------|
| Payments API | https://api.example.com/health | Healthy | 2026-12-27 16:42 | 184 ms |
| Account Service | https://accounts.example.com/health | Healthy | 2026-12-27 16:41 | 221 ms |
| Search Service | https://search.example.com/status | Degraded | 2026-12-27 16:38 | 1.48 s |
| Notification Worker | https://notifications.example.com/ping | Unhealthy | 2026-12-27 16:35 | Timeout |

Endpoint Detail — Endpoint Configuration:
Name: Payments API · URL: https://api.example.com/health · Timeout: 5 seconds · Latest Status: Healthy · Average Latency: 184 ms

---

## 7. Project Structure

```
apiwatch/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── routers/
│   │       └── endpoints.py
│   ├── tests/
│   │   ├── test_api.py
│   │   └── test_database.py
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   ├── api/
    │   │   └── client.ts
    │   ├── components/
    │   │   ├── EndpointTable.tsx
    │   │   └── EndpointForm.tsx
    │   └── pages/
    │       └── Dashboard.tsx
    ├── package.json
    └── vite.config.ts
```

---

## 8. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|-------------|
| 1 | GET | `/api/health` | Verify API availability | — | `{ status, database }` | 200, 503 |
| 2 | POST | `/api/endpoints` | Register an endpoint | `{ name, url, timeout_seconds }` | `{ id, name, url, timeout_seconds }` | 201, 422, 500 |
| 3 | GET | `/api/endpoints` | List endpoints and latest statuses | — | `[{ id, name, url, status, latency_ms, last_checked_at }]` | 200 |
| 4 | GET | `/api/endpoints/{id}` | Retrieve one endpoint | — | `{ id, name, url, timeout_seconds, latest_check }` | 200, 404 |
| 5 | DELETE | `/api/endpoints/{id}` | Remove an endpoint | — | `{ deleted }` | 200, 404 |
| 6 | POST | `/api/endpoints/{id}/check` | Trigger a health check | — | `{ status, status_code, latency_ms, checked_at, error }` | 200, 404, 422, 504 |

---

## 9. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
