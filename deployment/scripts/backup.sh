#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies - Production Database Backup Script
# ==============================================================================

set -euo pipefail

BACKUP_DIR="backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
ENV_FILE=".env.production"

if [ ! -f "$ENV_FILE" ]; then
    echo "[-] Error: $ENV_FILE not found." >&2
    exit 1
fi

# Load variables
# shellcheck disable=SC1090
export $(grep -v '^#' "$ENV_FILE" | xargs)

mkdir -p "$BACKUP_DIR"

BACKUP_FILE="${BACKUP_DIR}/backup_${MYSQL_DATABASE}_${TIMESTAMP}.sql.gz"

echo "[+] Starting database backup for database: ${MYSQL_DATABASE}..."

# Perform consistent online backup using mysqldump inside container
docker compose -f docker-compose.prod.yml exec -T mysql \
  mysqldump -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --default-character-set=utf8mb4 \
  "${MYSQL_DATABASE}" | gzip > "$BACKUP_FILE"

# Verify backup was created and is non-empty
if [ -s "$BACKUP_FILE" ]; then
    BACKUP_SIZE=$(ls -lh "$BACKUP_FILE" | awk '{print $5}')
    echo "[+] Backup successfully created: $BACKUP_FILE (Size: $BACKUP_SIZE)"
else
    echo "[-] Error: Backup failed or produced an empty file!" >&2
    rm -f "$BACKUP_FILE"
    exit 1
fi

# Retention policy: Remove backups older than 30 days
echo "[+] Cleaning up backups older than 30 days..."
find "$BACKUP_DIR" -type f -name "backup_*.sql.gz" -mtime +30 -exec rm -f {} \;
echo "[+] Backup complete and verified."
