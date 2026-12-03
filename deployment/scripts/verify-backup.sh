#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Database Backup Deep Verification Script
# ==============================================================================

set -euo pipefail

BACKUP_FILE="${1:-}"

if [ -z "$BACKUP_FILE" ]; then
    echo "[-] Error: Usage: $0 <path_to_backup.sql.gz>" >&2
    exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
    echo "[-] Error: Backup file does not exist: '$BACKUP_FILE'" >&2
    exit 1
fi

echo "======================================================================"
echo " Deep Backup Integrity Verification"
echo " Target File: $(basename "$BACKUP_FILE")"
echo "======================================================================"

# 1. Non-zero size check
FILE_SIZE=$(wc -c < "$BACKUP_FILE")
if [ "$FILE_SIZE" -lt 1024 ]; then
    echo "[-] FAIL: Backup file is suspiciously small ($FILE_SIZE bytes). Corrupt or empty dump!" >&2
    exit 1
fi
echo "[+] Size Check: $FILE_SIZE bytes [OK]"

# 2. Gzip Header & Checksum Verification
if gzip -t "$BACKUP_FILE" 2>/dev/null; then
    echo "[+] Compression Check: Gzip integrity test passed [OK]"
else
    echo "[-] FAIL: Gzip archive is corrupted or incomplete!" >&2
    exit 1
fi

# 3. Core Database Tables Verification
REQUIRED_TABLES=(
    "users"
    "roles"
    "permissions"
    "courses"
    "batches"
    "students"
    "attendance"
    "exams"
    "student_fees"
    "payments"
    "audit_logs"
    "system_settings"
)

echo "[+] Scanning SQL dump contents for essential institute tables..."

# Extract table create statements or table markers
TABLES_FOUND=0
MISSING_TABLES=()

for TABLE in "${REQUIRED_TABLES[@]}"; do
    if gzip -dc "$BACKUP_FILE" | grep -q -E "(CREATE TABLE \`${TABLE}\`|INSERT INTO \`${TABLE}\`|Table structure for table \`${TABLE}\`)"; then
        echo "    - Table \`${TABLE}\`: Present [OK]"
        TABLES_FOUND=$((TABLES_FOUND + 1))
    else
        echo "    - Table \`${TABLE}\`: MISSING [FAIL]"
        MISSING_TABLES+=("$TABLE")
    fi
done

echo "----------------------------------------------------------------------"
echo "[+] Tables Verified: $TABLES_FOUND / ${#REQUIRED_TABLES[@]}"

if [ ${#MISSING_TABLES[@]} -gt 0 ]; then
    echo "[-] FAIL: Backup verification failed. Missing tables: ${MISSING_TABLES[*]}" >&2
    exit 1
fi

echo "[+] All ${#REQUIRED_TABLES[@]} essential production tables verified successfully."
echo "======================================================================"
echo " BACKUP VERIFICATION STATUS: PASSED"
echo "======================================================================"
exit 0
