#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Alert Dispatcher (Multi-Channel with Deduplication)
# ==============================================================================

set -euo pipefail

LEVEL="${1:-INFO}"         # INFO, WARNING, CRITICAL
TITLE="${2:-Notification}" # Brief subject
MESSAGE="${3:-No details}" # Full message body

ENV_FILE=".env.production"
LOG_DIR="deployment/logs"
COOLDOWN_DIR="${LOG_DIR}/cooldowns"
ALERT_LOG="${LOG_DIR}/alerts.log"

mkdir -p "$LOG_DIR" "$COOLDOWN_DIR"

if [ -f "$ENV_FILE" ]; then
    # shellcheck disable=SC1090
    export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)
fi

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# 1. Deduplication / Cooldown (Prevent alert storms within 60 minutes for the same title)
TITLE_HASH=$(echo -n "${LEVEL}_${TITLE}" | md5sum 2>/dev/null | cut -d' ' -f1 || echo "${LEVEL}_${TITLE}")
COOLDOWN_FILE="${COOLDOWN_DIR}/${TITLE_HASH}.lock"

CURRENT_TIME=$(date +%s)
if [ -f "$COOLDOWN_FILE" ]; then
    LAST_TIME=$(cat "$COOLDOWN_FILE" 2>/dev/null || echo 0)
    DIFF=$((CURRENT_TIME - LAST_TIME))
    if [ "$DIFF" -lt 3600 ] && [ "$LEVEL" != "CRITICAL" ]; then
        echo "[*] Suppressing duplicate alert '${TITLE}' (sent ${DIFF}s ago)." >> "$ALERT_LOG"
        exit 0
    fi
fi
echo "$CURRENT_TIME" > "$COOLDOWN_FILE"

# 2. Local Audit Log
echo "[$TIMESTAMP] [$LEVEL] $TITLE: $MESSAGE" >> "$ALERT_LOG"
echo "[$LEVEL] $TITLE: $MESSAGE"

# 3. Webhook Notification (Slack / Discord / Teams / Generic Webhook)
WEBHOOK_URL="${ALERT_WEBHOOK_URL:-}"
if [ -n "$WEBHOOK_URL" ]; then
    EMOJI=":information_source:"
    if [ "$LEVEL" = "WARNING" ]; then EMOJI=":warning:"; fi
    if [ "$LEVEL" = "CRITICAL" ]; then EMOJI=":rotating_light:"; fi

    PAYLOAD=$(cat <<EOF
{
  "text": "$EMOJI *[$LEVEL] RBG Institute Alert: $TITLE*\n$MESSAGE\n_Timestamp: $TIMESTAMP_",
  "level": "$LEVEL",
  "title": "$TITLE",
  "message": "$MESSAGE",
  "timestamp": "$TIMESTAMP"
}
EOF
)
    curl -s -X POST -H 'Content-type: application/json' --data "$PAYLOAD" "$WEBHOOK_URL" > /dev/null 2>&1 || {
        echo "[-] Warning: Failed to send alert to webhook: $WEBHOOK_URL" >> "$ALERT_LOG"
    }
fi

# 4. Email Notification
ALERT_EMAIL="${ALERT_EMAIL:-}"
if [ -n "$ALERT_EMAIL" ]; then
    SUBJECT="[$LEVEL] RBG Institute Alert: $TITLE"
    BODY="RBG Institute Production Monitoring Alert\n\nLevel: $LEVEL\nSubject: $TITLE\nTimestamp: $TIMESTAMP\n\nDetails:\n$MESSAGE\n"
    if command -v mail &> /dev/null; then
        echo -e "$BODY" | mail -s "$SUBJECT" "$ALERT_EMAIL" 2>/dev/null || true
    elif command -v sendmail &> /dev/null; then
        echo -e "Subject: $SUBJECT\nTo: $ALERT_EMAIL\n\n$BODY" | sendmail -t 2>/dev/null || true
    fi
fi

exit 0
