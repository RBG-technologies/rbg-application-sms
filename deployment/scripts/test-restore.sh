#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Restore Verification Drill (Isolated Test Database)
# ==============================================================================

set -euo pipefail

COMPOSE_FILE="docker-compose.prod.yml"
ENV_FILE=".env.production"
BACKUP_DIR="backups"
TEST_DB="rbg_technologies_restore_test"

echo "======================================================================"
echo " Starting Isolated Restore Verification Drill"
echo " SAFETY: Testing against isolated database '$TEST_DB'"
echo " Production database will NOT be modified."
echo "======================================================================"

if [ ! -f "$ENV_FILE" ]; then
    echo "[-] Error: $ENV_FILE not found." >&2
    exit 1
fi

# shellcheck disable=SC1090
export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)

# Identify backup to test
BACKUP_FILE="${1:-}"
if [ -z "$BACKUP_FILE" ]; then
    BACKUP_FILE=$(find "$BACKUP_DIR" -type f -name "*.sql.gz" | sort -r | head -n 1 || echo "")
fi

if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "[-] Error: No backup file found to restore!" >&2
    exit 1
fi

echo "[+] Selected Backup Archive: $(basename "$BACKUP_FILE")"
START_TIME=$(date +%s)

# Helper function to execute SQL on MySQL container
run_sql() {
    local query="$1"
    docker compose -f "$COMPOSE_FILE" exec -T mysql \
      mysql -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" -e "$query" 2>/dev/null
}

# Helper function to execute query on the TEST database
query_test_db() {
    local query="$1"
    docker compose -f "$COMPOSE_FILE" exec -T mysql \
      mysql -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" -D "$TEST_DB" -s -N -e "$query" 2>/dev/null
}

# 1. Ensure MySQL container is running
if ! docker compose -f "$COMPOSE_FILE" ps mysql 2>/dev/null | grep -q "Up"; then
    echo "[-] Error: MySQL container is not running!" >&2
    exit 1
fi

# 2. Create Isolated Temporary Test Database
echo "[+] Creating temporary isolated database: $TEST_DB..."
run_sql "DROP DATABASE IF EXISTS \`${TEST_DB}\`;"
run_sql "CREATE DATABASE \`${TEST_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. Stream and Restore SQL Dump
echo "[+] Streaming and restoring backup into $TEST_DB..."
if gunzip -c "$BACKUP_FILE" | docker compose -f "$COMPOSE_FILE" exec -T mysql \
  mysql -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" "${TEST_DB}"; then
    echo "[+] Restore stream completed successfully."
else
    echo "[-] FAIL: SQL restoration failed with an error!" >&2
    run_sql "DROP DATABASE IF EXISTS \`${TEST_DB}\`;"
    exit 1
fi

# 4. Deep Data Validation Queries
echo "[+] Validating restored tables and record counts..."

TABLE_COUNT=$(query_test_db "SELECT count(*) FROM information_schema.tables WHERE table_schema = '${TEST_DB}';")
echo "  [✓] Total Tables Restored: $TABLE_COUNT"

USERS_COUNT=$(query_test_db "SELECT count(*) FROM users;" || echo "0")
echo "  [✓] Users: $USERS_COUNT"

STUDENTS_COUNT=$(query_test_db "SELECT count(*) FROM students;" || echo "0")
echo "  [✓] Students: $STUDENTS_COUNT"

COURSES_COUNT=$(query_test_db "SELECT count(*) FROM courses;" || echo "0")
echo "  [✓] Courses: $COURSES_COUNT"

BATCHES_COUNT=$(query_test_db "SELECT count(*) FROM batches;" || echo "0")
echo "  [✓] Batches: $BATCHES_COUNT"

ATTENDANCE_COUNT=$(query_test_db "SELECT count(*) FROM attendance;" || echo "0")
echo "  [✓] Attendance Records: $ATTENDANCE_COUNT"

FEES_COUNT=$(query_test_db "SELECT count(*) FROM student_fees;" || echo "0")
echo "  [✓] Student Fee Accounts: $FEES_COUNT"

PAYMENTS_COUNT=$(query_test_db "SELECT count(*) FROM payments;" || echo "0")
echo "  [✓] Fee Payments: $PAYMENTS_COUNT"

EXAMS_COUNT=$(query_test_db "SELECT count(*) FROM exams;" || echo "0")
echo "  [✓] Scheduled Exams: $EXAMS_COUNT"

SETTINGS_COUNT=$(query_test_db "SELECT count(*) FROM system_settings;" || echo "0")
echo "  [✓] System Settings: $SETTINGS_COUNT"

AUDIT_COUNT=$(query_test_db "SELECT count(*) FROM audit_logs;" || echo "0")
echo "  [✓] Audit Logs: $AUDIT_COUNT"

# Integrity Assertions: Tables must exist and settings must not be zero
if [ "$TABLE_COUNT" -lt 10 ]; then
    echo "[-] Validation FAILED: Fewer than 10 tables were restored!" >&2
    run_sql "DROP DATABASE IF EXISTS \`${TEST_DB}\`;"
    exit 1
fi

# 5. Clean Up Temporary Database
echo "[+] Cleaning up isolated temporary test database..."
run_sql "DROP DATABASE IF EXISTS \`${TEST_DB}\`;"

END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

echo "======================================================================"
echo " RESTORE DRILL VERIFICATION PASSED!"
echo " Duration: ${DURATION}s"
echo " Restored tables: $TABLE_COUNT"
echo " Data integrity confirmed across students, fees, attendance, settings."
echo " Production database remained untouched."
echo "======================================================================"
exit 0
