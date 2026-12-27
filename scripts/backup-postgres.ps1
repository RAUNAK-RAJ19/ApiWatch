$ErrorActionPreference = "Stop"

docker compose -f docker-compose.prod.yml --profile backup run --rm backup
if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL backup failed."
}
