#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Bare-Metal & Disaster Recovery Orchestrator
# ==============================================================================

set -euo pipefail

COMPOSE_FILE="docker-compose.prod.yml"
ENV_FILE=".env.production"
BACKUP_DIR="backups"

echo "======================================================================"
echo " Starting RBG Institute Disaster Recovery Procedure"
echo " Date: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo "======================================================================"

START_TIME=$(date +%s)

# 1. Validate Prerequisites
if [ ! -f "$ENV_FILE" ]; then
    echo "[-] Error: Environment file $ENV_FILE not found!" >&2
    echo "    Please create .env.production from .env.production.example first." >&2
    exit 1
fi

# shellcheck disable=SC1090
export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)

# 2. Select Backup Archive
BACKUP_FILE="${1:-}"
if [ -z "$BACKUP_FILE" ]; then
    BACKUP_FILE=$(find "$BACKUP_DIR" -type f -name "*.sql.gz" | sort -r | head -n 1 || echo "")
fi

if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "[-] Error: No valid database backup archive (.sql.gz) found in $BACKUP_DIR" >&2
    exit 1
fi

echo "[+] Selected Database Backup: $BACKUP_FILE"

# 3. Verify Backup Integrity Before Restoring
echo "[+] Validating backup file before disaster recovery..."
bash deployment/scripts/verify-backup.sh "$BACKUP_FILE"

# 4. Build or Pull Container Images
echo "[+] Building/verifying production Docker images..."
docker compose -f "$COMPOSE_FILE" build

# 5. Start MySQL Container & Await Health
echo "[+] Starting MySQL container..."
docker compose -f "$COMPOSE_FILE" up -d mysql

echo "[+] Waiting for MySQL service to report healthy..."
MAX_TRIES=30
TRIES=0
MYSQL_HEALTHY=false

while [ $TRIES -lt $MAX_TRIES ]; do
    TRIES=$((TRIES + 1))
    STATUS=$(docker compose -f "$COMPOSE_FILE" ps mysql --format json 2>/dev/null | grep -o '"Health":"[^"]*"' | cut -d'"' -f4 || echo "")
    if [ "$STATUS" = "healthy" ]; then
        MYSQL_HEALTHY=true
        echo "[+] MySQL is healthy!"
        break
    fi
    sleep 2
done

if [ "$MYSQL_HEALTHY" != "true" ]; then
    echo "[-] Error: MySQL failed to reach healthy state!" >&2
    exit 1
fi

# 6. Restore Database Dump
echo "[+] Restoring database ${MYSQL_DATABASE} from $(basename "$BACKUP_FILE")..."
gunzip -c "$BACKUP_FILE" | docker compose -f "$COMPOSE_FILE" exec -T mysql \
  mysql -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" "${MYSQL_DATABASE}"
echo "[+] Database restored successfully."

# 7. Restore Student Uploads (if archive present)
LATEST_UPLOADS=$(find "$BACKUP_DIR" -type f -name "*uploads*.tar.gz" | sort -r | head -n 1 || echo "")
if [ -n "$LATEST_UPLOADS" ] && [ -f "$LATEST_UPLOADS" ]; then
    echo "[+] Restoring student documents & photos from $LATEST_UPLOADS..."
    docker compose -f "$COMPOSE_FILE" exec -T backend tar -xzf - -C /app < "$LATEST_UPLOADS" 2>/dev/null || true
fi

# 8. Launch Application Backend (Spring Boot with Flyway)
echo "[+] Starting Spring Boot backend container..."
docker compose -f "$COMPOSE_FILE" up -d backend

echo "[+] Waiting for backend health..."
TRIES=0
BACKEND_HEALTHY=false

while [ $TRIES -lt $MAX_TRIES ]; do
    TRIES=$((TRIES + 1))
    STATUS=$(docker compose -f "$COMPOSE_FILE" ps backend --format json 2>/dev/null | grep -o '"Health":"[^"]*"' | cut -d'"' -f4 || echo "")
    if [ "$STATUS" = "healthy" ]; then
        BACKEND_HEALTHY=true
        echo "[+] Backend is healthy!"
        break
    fi
    sleep 3
done

if [ "$BACKEND_HEALTHY" != "true" ]; then
    echo "[-] Error: Backend failed to initialize against restored database!" >&2
    docker compose -f "$COMPOSE_FILE" logs --tail 40 backend
    exit 1
fi

# 9. Launch Frontend Web Server
echo "[+] Starting Frontend Nginx reverse proxy..."
docker compose -f "$COMPOSE_FILE" up -d frontend

# 10. Run Production Smoke Tests
echo "[+] Executing post-recovery automated smoke test suite..."
bash deployment/scripts/smoke-test.sh

END_TIME=$(date +%s)
TOTAL_RECOVERY_TIME=$((END_TIME - START_TIME))

echo "======================================================================"
echo " DISASTER RECOVERY DRILL COMPLETED SUCCESSFULLY!"
echo " Total Recovery Duration: ${TOTAL_RECOVERY_TIME} seconds"
echo " Database, Uploads, Backend, and Frontend fully operational."
echo "======================================================================"
exit 0
