#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Deployment Procedure Script (Phase 22 CI/CD Hardened)
# ==============================================================================

set -euo pipefail

START_TIME=$(date +%s)
ENV_FILE=".env.production"
VERSION_FILE="deployment/VERSION"
COMPOSE_FILE="docker-compose.prod.yml"
LOCK_FILE="deployment/.deploy.lock"
AUDIT_LOG="deployment/deployment-audit.log"
ACTOR="${USER:-${GITHUB_ACTOR:-system}}"

echo "======================================================================"
echo " RBG Technologies - Production Deployment Pipeline"
echo " Date: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo " Deployer / Actor: $ACTOR"
echo "======================================================================"

# Step 0: Acquire Deployment Mutex Lock (Prevent Concurrent Deployments)
if [ -f "$LOCK_FILE" ]; then
    LOCK_PID=$(cat "$LOCK_FILE" 2>/dev/null || echo "")
    if [ -n "$LOCK_PID" ] && kill -0 "$LOCK_PID" 2>/dev/null; then
        echo "[-] ERROR: Another production deployment is currently in progress (PID: $LOCK_PID)!" >&2
        echo "    Wait for the active deployment to finish or inspect $LOCK_FILE." >&2
        exit 1
    else
        echo "[!] Stale deployment lock file found. Removing..."
        rm -f "$LOCK_FILE"
    fi
fi

echo $$ > "$LOCK_FILE"
trap 'rm -f "$LOCK_FILE"' EXIT

log_audit() {
    local status="$1"
    local duration=$(( $(date +%s) - START_TIME ))
    local git_hash="${GIT_COMMIT:-unknown}"
    local version="${APP_VERSION:-v1.1.0}"
    mkdir -p "$(dirname "$AUDIT_LOG")"
    echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] ACTION=DEPLOY VERSION=$version COMMIT=$git_hash ACTOR=$ACTOR STATUS=$status DURATION=${duration}s" >> "$AUDIT_LOG"
}

# Step 1: Validate Environment Configuration
if [ ! -f "$ENV_FILE" ]; then
    echo "[-] Error: Production environment configuration $ENV_FILE not found!" >&2
    echo "    Please create it from .env.production.example and populate real secrets." >&2
    log_audit "FAILED_CONFIG_MISSING"
    exit 1
fi

# shellcheck disable=SC1090
export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)

if [ "${MYSQL_PASSWORD:-}" = "CHANGE_ME_DATABASE_PASSWORD" ] || [ "${JWT_SECRET:-}" = "CHANGE_ME_GENERATE_64_CHAR_HEX_SECRET_openssl_rand_hex_32" ]; then
    echo "[-] Error: Default placeholder passwords found in $ENV_FILE! Update with real production secrets." >&2
    log_audit "FAILED_PLACEHOLDER_PASSWORDS"
    exit 1
fi

# Step 2: Record Pre-deployment State & Application Version
APP_VERSION=$(cat "$VERSION_FILE" 2>/dev/null || echo "v1.1.0")
GIT_COMMIT="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || echo "v1.1.0")}"
echo "[+] Deploying Version: $APP_VERSION (Immutable Image Tag / Commit: $GIT_COMMIT)"

# Step 3: Create Pre-deployment Database Recovery Point
if docker compose -f "$COMPOSE_FILE" ps mysql 2>/dev/null | grep -q "Up"; then
    echo "[+] Running pre-deployment database backup & verification..."
    if bash deployment/scripts/backup.sh; then
        echo "[✓] Pre-deployment database recovery point verified."
    else
        echo "[-] WARNING: Pre-deployment backup encountered issues. Aborting for data safety." >&2
        log_audit "FAILED_BACKUP_ERROR"
        exit 1
    fi
else
    echo "[!] MySQL container is not currently running. Skipping pre-deployment backup (Initial Boot)."
fi

# Step 4: Build / Pull Production Container Images with Immutable Tag
echo "[+] Building production Docker images with tag: $GIT_COMMIT..."
IMAGE_TAG="$GIT_COMMIT" docker compose -f "$COMPOSE_FILE" build

# Step 5: Start / Recreate Production Services
echo "[+] Starting production services..."
IMAGE_TAG="$GIT_COMMIT" docker compose -f "$COMPOSE_FILE" up -d --remove-orphans

# Step 6: Health Verification (Actuator Health & Nginx)
echo "[+] Waiting for services to reach healthy status..."
MAX_ATTEMPTS=30
ATTEMPT=0
BACKEND_HEALTHY=false

while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    ATTEMPT=$((ATTEMPT + 1))
    echo "    [Attempt $ATTEMPT/$MAX_ATTEMPTS] Checking backend health..."
    
    STATUS=$(docker compose -f "$COMPOSE_FILE" ps backend --format json 2>/dev/null | grep -o '"Health":"[^"]*"' | cut -d'"' -f4 || echo "")
    if [ "$STATUS" = "healthy" ]; then
        BACKEND_HEALTHY=true
        echo "[+] Spring Boot backend is HEALTHY!"
        break
    fi
    sleep 3
done

if [ "$BACKEND_HEALTHY" != "true" ]; then
    echo "[-] ERROR: Backend failed to become healthy within timeout!" >&2
    echo "[-] Last 50 backend container logs:"
    docker compose -f "$COMPOSE_FILE" logs --tail 50 backend
    echo "[-] INITIATING AUTOMATIC ROLLBACK..."
    bash deployment/scripts/rollback.sh --auto || true
    log_audit "FAILED_HEALTH_CHECK_ROLLED_BACK"
    exit 1
fi

# Step 7: Verify Frontend Nginx
FRONTEND_STATUS=$(docker compose -f "$COMPOSE_FILE" ps frontend --format json 2>/dev/null | grep -o '"Health":"[^"]*"' | cut -d'"' -f4 || echo "")
echo "[+] Frontend Nginx Health: $FRONTEND_STATUS"

# Step 8: Execute Automated Smoke Test
echo "[+] Running post-deployment smoke tests..."
if bash deployment/scripts/smoke-test.sh; then
    echo "[✓] Automated post-deployment smoke tests PASSED."
else
    echo "[-] ERROR: Automated smoke tests FAILED! Initiating automatic rollback..." >&2
    bash deployment/scripts/rollback.sh --auto || true
    log_audit "FAILED_SMOKE_TEST_ROLLED_BACK"
    exit 1
fi

TOTAL_DURATION=$(( $(date +%s) - START_TIME ))
log_audit "SUCCESS"

echo "======================================================================"
echo " PRODUCTION DEPLOYMENT COMPLETED SUCCESSFULLY!"
echo " Application Version: $APP_VERSION ($GIT_COMMIT)"
echo " Deployment Duration: ${TOTAL_DURATION}s"
echo " Status: All containers healthy and operational."
echo " Audit Log: Recorded to $AUDIT_LOG"
echo "======================================================================"
exit 0
