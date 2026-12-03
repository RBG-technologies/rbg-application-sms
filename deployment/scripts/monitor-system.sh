#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production System Health, Resources & Backup Monitoring Daemon
# ==============================================================================

set -euo pipefail

COMPOSE_FILE="docker-compose.prod.yml"
BACKUP_DIR="backups"
LOG_FILE="deployment/logs/monitor.log"

mkdir -p "deployment/logs"

log() {
    local msg="[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] $1"
    echo "$msg" >> "$LOG_FILE"
}

# 1. Container Availability Monitoring
CRITICAL_SERVICES=("mysql" "backend" "frontend")
for SERVICE in "${CRITICAL_SERVICES[@]}"; do
    STATUS=$(docker compose -f "$COMPOSE_FILE" ps "$SERVICE" --format json 2>/dev/null || echo "")
    if ! echo "$STATUS" | grep -q '"State":"running"'; then
        MSG="Container for service '$SERVICE' is NOT running or restarting continuously!"
        log "[-] $MSG"
        bash deployment/scripts/send-alert.sh CRITICAL "Container Down: $SERVICE" "$MSG"
    fi
done

# 2. Host Disk Storage Monitoring
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
log "[+] Host Root Disk Usage: ${DISK_USAGE}%"

if [ "$DISK_USAGE" -ge 90 ]; then
    MSG="Host disk usage is critically high: ${DISK_USAGE}%. Immediate cleanup required!"
    log "[-] $MSG"
    bash deployment/scripts/send-alert.sh CRITICAL "Disk Critically Full" "$MSG"
elif [ "$DISK_USAGE" -ge 80 ]; then
    MSG="Host disk usage is at high warning level: ${DISK_USAGE}%."
    log "[!] $MSG"
    bash deployment/scripts/send-alert.sh WARNING "High Disk Usage Warning" "$MSG"
elif [ "$DISK_USAGE" -ge 70 ]; then
    MSG="Host disk usage has reached warning threshold: ${DISK_USAGE}%."
    log "[*] $MSG"
    bash deployment/scripts/send-alert.sh WARNING "Disk Usage Warning" "$MSG"
fi

# 3. Host Memory (RAM) Monitoring
FREE_MEM_MB=$(free -m 2>/dev/null | awk '/^Mem:/{print $7}' || echo "1000")
if [ "$FREE_MEM_MB" -lt 250 ]; then
    MSG="Available host memory is critically low: ${FREE_MEM_MB}MB free."
    log "[-] $MSG"
    bash deployment/scripts/send-alert.sh WARNING "Low Memory Warning" "$MSG"
fi

# 4. Backup Freshness & Integrity Monitoring
LATEST_BACKUP=$(find "$BACKUP_DIR" -type f -name "*.sql.gz" | sort -r | head -n 1 || echo "")
if [ -z "$LATEST_BACKUP" ] || [ ! -f "$LATEST_BACKUP" ]; then
    MSG="CRITICAL: No database backups found in $BACKUP_DIR! Automated backups may not be running."
    log "[-] $MSG"
    bash deployment/scripts/send-alert.sh CRITICAL "Missing Database Backup" "$MSG"
else
    # Check backup age (Alert if older than 26 hours = 93600 seconds)
    BACKUP_TIME=$(stat -c %Y "$LATEST_BACKUP" 2>/dev/null || stat -f %m "$LATEST_BACKUP" 2>/dev/null || echo "0")
    CURRENT_TIME=$(date +%s)
    AGE_SECONDS=$((CURRENT_TIME - BACKUP_TIME))
    AGE_HOURS=$((AGE_SECONDS / 3600))
    
    if [ "$AGE_SECONDS" -gt 93600 ]; then
        MSG="Latest backup $(basename "$LATEST_BACKUP") is ${AGE_HOURS} hours old (> 26h threshold)!"
        log "[-] $MSG"
        bash deployment/scripts/send-alert.sh CRITICAL "Stale Database Backup" "$MSG"
    else
        log "[+] Latest backup freshness: ${AGE_HOURS}h old ($(basename "$LATEST_BACKUP")) [OK]"
    fi
fi

# 5. Application Layer Health Probe
if ! bash deployment/scripts/health-check.sh > /dev/null 2>&1; then
    MSG="Application health probe failed! One or more services are reporting unhealthy."
    log "[-] $MSG"
    bash deployment/scripts/send-alert.sh CRITICAL "Application Health Check Failed" "$MSG"
fi

log "[+] Monitoring run completed successfully."
exit 0
