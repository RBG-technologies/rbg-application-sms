#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production End-to-End Health Probe
# ==============================================================================

set -euo pipefail

ENV_FILE=".env.production"
COMPOSE_FILE="docker-compose.prod.yml"

BASE_URL="http://localhost"
if [ -f "$ENV_FILE" ]; then
    # shellcheck disable=SC1090
    export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)
    if [ -n "${DOMAIN_NAME:-}" ] && [ "$DOMAIN_NAME" != "localhost" ]; then
        BASE_URL="https://${DOMAIN_NAME}"
    fi
fi

ERRORS=()

# 1. Nginx & Frontend Check
HTTP_STATUS=$(curl -k -s -o /dev/null -w "%{http_code}" "$BASE_URL/" || echo "000")
if [ "$HTTP_STATUS" != "200" ] && [ "$HTTP_STATUS" != "301" ]; then
    ERRORS+=("Frontend web server unreachable or returning HTTP $HTTP_STATUS")
fi

# 2. Backend Actuator Health Check (includes internal DB connection test)
HEALTH_PAYLOAD=$(curl -k -s "$BASE_URL/actuator/health" 2>/dev/null || echo "")
if ! echo "$HEALTH_PAYLOAD" | grep -q '"status":"UP"'; then
    ERRORS+=("Spring Boot actuator health reported DOWN or unreachable")
fi

# 3. Docker Container State Verification
for SERVICE in mysql backend frontend; do
    if docker compose -f "$COMPOSE_FILE" ps "$SERVICE" 2>/dev/null | grep -q "Up"; then
        : # Service is running
    else
        ERRORS+=("Docker container for '$SERVICE' is not running")
    fi
done

# Output summary
if [ ${#ERRORS[@]} -eq 0 ]; then
    echo "HEALTH_STATUS: PASS"
    echo "Message: All tiers (Nginx, React Frontend, Spring Boot API, MySQL) are healthy and operational."
    exit 0
else
    echo "HEALTH_STATUS: FAIL"
    for ERR in "${ERRORS[@]}"; do
        echo "  - Reason: $ERR"
    done
    exit 1
fi
