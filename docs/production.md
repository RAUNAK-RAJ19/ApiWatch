# Production deployment

The production Compose stack targets a Linux VPS with a public DNS name. Caddy
terminates HTTPS and obtains certificates automatically; PostgreSQL stores
application data; Redis backs shared API rate limits; Prometheus scrapes API
metrics.

## Prerequisites

- Docker Engine and the Docker Compose plugin.
- A DNS `A` record for `DOMAIN` pointing to the VPS.
- Inbound TCP ports 80 and 443 open. The API, PostgreSQL, Redis, and Prometheus
  ports are not published to the host.
- A strong, unique PostgreSQL password. URL-encode reserved characters in
  `DATABASE_URL`.

## Deploy

Copy `.env.production.example` to `.env`, replace the example domain and
credentials, and set `CORS_ORIGINS` to the exact HTTPS frontend origin. Keep
`.env` out of source control.

From the repository root:

```powershell
docker compose -f docker-compose.prod.yml config
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
```

The `migrate` service applies Alembic migrations before the API starts. The
production API does not create tables at startup. The first production database
must be empty; this stack does not import rows from an existing SQLite database.
Keep local SQLite files as-is and make a separate, reviewed data migration if
existing records must be retained.

## Monitoring and backups

Prometheus scrapes API metrics at `api:8000/metrics` on the private Compose
network. Prometheus itself is not published to the internet. Container logs are
available with `docker compose -f docker-compose.prod.yml logs`.

Run a one-off PostgreSQL backup from the repository root:

```powershell
.\scripts\backup-postgres.ps1
```

The custom-format dump is written under `backups/`. Schedule this command daily
with the host's task scheduler, copy backups off the VPS, set a retention policy,
and periodically test restore procedures. The local backup directory alone is
not disaster recovery.

## Before public launch

The application currently has no user authentication, and endpoint checks make
outbound requests to registered URLs. Add an access-control policy and
server-side request protections appropriate to the intended users before
exposing endpoint management publicly. Rate limiting is an abuse-control layer,
not authentication.
