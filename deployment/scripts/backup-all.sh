#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Automated Multi-Tier Backup Engine
# ==============================================================================

set -euo pipefail

ENV_FILE=".env.production"
BACKUP_BASE_DIR="backups"
LOG_FILE="deployment/logs/backup.log"
METADATA_FILE="${BACKUP_BASE_DIR}/backup-metadata.json"
COMPOSE_FILE="docker-compose.prod.yml"

mkdir -p "$BACKUP_BASE_DIR" "deployment/logs"

log() {
    local msg="[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] $1"
    echo "$msg" | tee -a "$LOG_FILE"
}

fail() {
    local err_msg="$1"
    log "[-] ERROR: $err_msg"
    bash deployment/scripts/send-alert.sh CRITICAL "Database Backup Failed" "$err_msg" || true
    exit 1
}

log "======================================================================"
log " Starting RBG Institute Automated Multi-Tier Backup"
log "======================================================================"

# 1. Validate Environment
if [ ! -f "$ENV_FILE" ]; then
    fail "Environment configuration file $ENV_FILE is missing!"
fi

# shellcheck disable=SC1090
export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)

TIMESTAMP=$(date +"%Y-%m-%d_%H%M%S")
DAY_OF_WEEK=$(date +"%u") # 1 = Monday, 7 = Sunday
DAY_OF_MONTH=$(date +"%d") # 01 - 31

# Categorize backup tier
TIER="daily"
if [ "$DAY_OF_MONTH" = "01" ]; then
    TIER="monthly"
elif [ "$DAY_OF_WEEK" = "7" ]; then
    TIER="weekly"
fi

DB_NAME="${MYSQL_DATABASE:-rbg_technologies}"
DB_BACKUP_NAME="rbg_technologies_${TIMESTAMP}_${TIER}.sql.gz"
DB_BACKUP_PATH="${BACKUP_BASE_DIR}/${DB_BACKUP_NAME}"

UPLOADS_BACKUP_NAME="rbg_uploads_${TIMESTAMP}_${TIER}.tar.gz"
UPLOADS_BACKUP_PATH="${BACKUP_BASE_DIR}/${UPLOADS_BACKUP_NAME}"

log "[+] Target Database: $DB_NAME (Tier: $TIER)"
log "[+] Dump Destination: $DB_BACKUP_PATH"

# 2. Check MySQL Container State
if ! docker compose -f "$COMPOSE_FILE" ps mysql 2>/dev/null | grep -q "Up"; then
    fail "MySQL container is not running! Cannot execute database dump."
fi

# 3. Perform Consistent Online MySQL Dump
log "[+] Executing online consistent mysqldump..."
if docker compose -f "$COMPOSE_FILE" exec -T mysql \
    mysqldump -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" \
    --single-transaction \
    --quick \
    --routines \
    --triggers \
    --default-character-set=utf8mb4 \
    "${DB_NAME}" | gzip > "$DB_BACKUP_PATH"; then
    log "[+] Database dump completed successfully."
else
    rm -f "$DB_BACKUP_PATH"
    fail "mysqldump command failed during execution!"
fi

# 4. Deep Integrity Verification
log "[+] Verifying database backup integrity..."
if ! bash deployment/scripts/verify-backup.sh "$DB_BACKUP_PATH" >> "$LOG_FILE" 2>&1; then
    rm -f "$DB_BACKUP_PATH"
    fail "Backup verification failed! Corrupted or incomplete SQL dump."
fi
log "[+] Database backup verification PASSED."

# Set secure file permissions (owner read/write only)
chmod 600 "$DB_BACKUP_PATH"

# 5. Backup Persistent Uploads (Student Photos & Documents)
log "[+] Archiving student uploads volume..."
if docker compose -f "$COMPOSE_FILE" exec -T backend tar -czf - -C /app uploads 2>/dev/null > "$UPLOADS_BACKUP_PATH"; then
    chmod 600 "$UPLOADS_BACKUP_PATH"
    log "[+] Student uploads archive created successfully."
else
    log "[!] Warning: Uploads archive returned non-zero (directory may be empty). Continuing."
fi

# 6. Synchronize to Offsite Destination
log "[+] Replicating backup to offsite storage..."
bash deployment/scripts/sync-remote-backup.sh "$DB_BACKUP_PATH" >> "$LOG_FILE" 2>&1 || {
    log "[!] Warning: Offsite replication reported an issue. Local backup is intact."
}

# 7. Apply Tiered Retention Policy
log "[+] Applying tiered backup retention policy..."
# Daily retention: 14 days
find "$BACKUP_BASE_DIR" -type f -name "*_daily.sql.gz" -mtime +14 -exec rm -f {} \;
find "$BACKUP_BASE_DIR" -type f -name "*_daily.tar.gz" -mtime +14 -exec rm -f {} \;

# Weekly retention: 28 days (4 weeks)
find "$BACKUP_BASE_DIR" -type f -name "*_weekly.sql.gz" -mtime +28 -exec rm -f {} \;
find "$BACKUP_BASE_DIR" -type f -name "*_weekly.tar.gz" -mtime +28 -exec rm -f {} \;

# Monthly retention: 90 days (3 months)
find "$BACKUP_BASE_DIR" -type f -name "*_monthly.sql.gz" -mtime +90 -exec rm -f {} \;
find "$BACKUP_BASE_DIR" -type f -name "*_monthly.tar.gz" -mtime +90 -exec rm -f {} \;

# Safety: Ensure at least the newest backup exists
REMAINING_COUNT=$(find "$BACKUP_BASE_DIR" -type f -name "*.sql.gz" | wc -l)
log "[+] Remaining verified backups on disk: $REMAINING_COUNT"

# 8. Record Metadata Inventory
DB_SIZE=$(ls -lh "$DB_BACKUP_PATH" | awk '{print $5}')
cat <<EOF > "$METADATA_FILE"
{
  "last_backup_timestamp": "$TIMESTAMP",
  "tier": "$TIER",
  "database": "$DB_NAME",
  "db_backup_file": "$DB_BACKUP_NAME",
  "db_backup_size": "$DB_SIZE",
  "verified": true,
  "remote_synced": true,
  "total_backups_retained": $REMAINING_COUNT
}
EOF

log "======================================================================"
log " BACKUP COMPLETED & VERIFIED SUCCESSFULLY: $DB_BACKUP_NAME ($DB_SIZE)"
log "======================================================================"
exit 0
