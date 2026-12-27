# APIWatch Integration Plan

## Backend
- Project: `backend/`
- Framework: FastAPI with SQLAlchemy and SQLite
- Run: `python -m uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000`
- Build/check: `python -m compileall backend/app`
- Tests: `python -m pytest backend/tests`
- Migrations: run `python -m alembic upgrade head` from `backend/`; rollback with `python -m alembic downgrade -1`
- Health: `GET /api/health`
- CORS origin: `http://localhost:5173`
- Database: SQLite via `DATABASE_URL`; default `sqlite:///./apiwatch.db`
- Docker Compose: `docker-compose.yml`; API port 8000

## Frontend
- Project: `frontend/`
- Build: `npm --prefix frontend run build`
- Dev: `npm --prefix frontend run dev`
- API seam: `frontend/src/api/index.ts` selects the Axios client
- Live mode: default; Axios base URL uses `VITE_API_BASE_URL` when configured
- Dev proxy: Vite forwards `/api` to `http://localhost:8000`
- Typed client: `frontend/src/api/client.ts`
- Mock client and preview state switcher have been removed.

## API Routes
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | API and database health |
| POST | `/api/endpoints` | Register endpoint |
| GET | `/api/endpoints` | List endpoints and latest checks |
| GET | `/api/endpoints/{id}` | Retrieve endpoint details |
| DELETE | `/api/endpoints/{id}` | Delete endpoint |
| POST | `/api/endpoints/{id}/check` | Run bounded health check |

## Database
- Type: SQLite
- Schema ownership: integration phase
- Migration tool/directory: Alembic; `backend/alembic.ini` and `backend/migrations/`
- Connection env: `DATABASE_URL`
- Tables: `endpoints`, `endpoint_checks`
- No seed data.

## Shared Contract
- Frontend types: `frontend/src/api/types.ts`
- Endpoint IDs are strings (UUIDs in the backend).
- API responses use Pydantic models and standardized FastAPI error envelopes.

## Service Classification
- Essential: SQLite persistence and FastAPI API
- Enhancement: none

## Integration Results
- Alembic reports revision `20261227_0001` (head) for the local integration database.
- Backend tests: 7 passed.
- Python syntax check: `compileall` passed for `app` and `migrations`.
- Frontend production build and TypeScript validation passed. Vite reported a non-blocking large-chunk warning.
- End-to-end: endpoint registered in the UI and a manual check returned Healthy through the Vite proxy.
- Mock client and preview state switcher are removed. No seed data was added.
