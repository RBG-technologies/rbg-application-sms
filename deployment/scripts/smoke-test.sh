#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Post-Deployment Automated Smoke Test
# ==============================================================================

set -euo pipefail

ENV_FILE=".env.production"
BASE_URL="http://localhost"
if [ -f "$ENV_FILE" ]; then
    # shellcheck disable=SC1090
    export $(grep -v '^#' "$ENV_FILE" | xargs)
    if [ -n "${DOMAIN_NAME:-}" ] && [ "$DOMAIN_NAME" != "localhost" ]; then
        BASE_URL="https://${DOMAIN_NAME}"
    fi
fi

echo "======================================================================"
echo " Running Production Smoke Tests against: $BASE_URL"
echo "======================================================================"

PASS_COUNT=0
FAIL_COUNT=0

record_result() {
    local test_name="$1"
    local status="$2"
    if [ "$status" -eq 0 ]; then
        echo "  [PASS] $test_name"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "  [FAIL] $test_name"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
}

# 1. Frontend Homepage Accessibility
echo "[1] Testing Frontend Web App..."
HTTP_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" "$BASE_URL/" || echo "000")
if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 301 ]; then
    record_result "Frontend SPA responds (HTTP $HTTP_CODE)" 0
else
    record_result "Frontend SPA responds (HTTP $HTTP_CODE)" 1
fi

# 2. Health Endpoint Verification
echo "[2] Testing Backend Health Actuator..."
HEALTH_BODY=$(curl -k -s "$BASE_URL/actuator/health" || echo "")
if echo "$HEALTH_BODY" | grep -q '"status":"UP"'; then
    record_result "Actuator health reports UP" 0
else
    record_result "Actuator health reports UP (Response: $HEALTH_BODY)" 1
fi

# 3. Security Boundary: Direct Public MySQL (Port 3306) Must Fail
echo "[3] Testing MySQL Port 3306 Public Shielding..."
if nc -z -w 2 localhost 3306 2>/dev/null; then
    record_result "MySQL port 3306 is NOT publicly accessible" 1
else
    record_result "MySQL port 3306 is NOT publicly accessible" 0
fi

# 4. Security Boundary: Direct Public Spring Boot (Port 8080) Must Fail
echo "[4] Testing Spring Boot Port 8080 Public Shielding..."
if nc -z -w 2 localhost 8080 2>/dev/null; then
    record_result "Spring Boot port 8080 is NOT publicly accessible" 1
else
    record_result "Spring Boot port 8080 is NOT publicly accessible" 0
fi

# 5. Authentication API Security (Rejects invalid credentials)
echo "[5] Testing Authentication Endpoint Protection..."
AUTH_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" \
  -H "Content-Type: application/json" \
  -d '{"username":"invalid_user_test","password":"invalid_password_test"}' \
  "$BASE_URL/api/auth/login" || echo "000")
if [ "$AUTH_CODE" -eq 401 ]; then
    record_result "Auth endpoint rejects invalid credentials (HTTP 401)" 0
else
    record_result "Auth endpoint rejects invalid credentials (HTTP $AUTH_CODE)" 1
fi

# 6. Protected Student Endpoint Security (Denies unauthenticated requests)
echo "[6] Testing Protected Student API..."
STUDENT_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/students" || echo "000")
if [ "$STUDENT_CODE" -eq 401 ]; then
    record_result "Student API blocks unauthenticated access (HTTP 401)" 0
else
    record_result "Student API blocks unauthenticated access (HTTP $STUDENT_CODE)" 1
fi

# 7. Protected Reports API Security
echo "[7] Testing Protected Reports API..."
REPORT_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/reports/students" || echo "000")
if [ "$REPORT_CODE" -eq 401 ]; then
    record_result "Reports API blocks unauthenticated access (HTTP 401)" 0
else
    record_result "Reports API blocks unauthenticated access (HTTP $REPORT_CODE)" 1
fi

# 8. Protected Settings API Security
echo "[8] Testing Protected Settings API..."
SETTING_CODE=$(curl -k -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/settings" || echo "000")
if [ "$SETTING_CODE" -eq 401 ]; then
    record_result "Settings API blocks unauthenticated access (HTTP 401)" 0
else
    record_result "Settings API blocks unauthenticated access (HTTP $SETTING_CODE)" 1
fi

echo "======================================================================"
echo " Smoke Test Summary: Passed: $PASS_COUNT | Failed: $FAIL_COUNT"
echo "======================================================================"

if [ "$FAIL_COUNT" -gt 0 ]; then
    exit 1
fi
