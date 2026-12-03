#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Offsite / Remote Backup Synchronization Script
# ==============================================================================

set -euo pipefail

BACKUP_FILE="${1:-}"

if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "[-] Error: Backup file not specified or does not exist: '$BACKUP_FILE'" >&2
    exit 1
fi

ENV_FILE=".env.production"
if [ -f "$ENV_FILE" ]; then
    # shellcheck disable=SC1090
    export $(grep -v '^#' "$ENV_FILE" | xargs 2>/dev/null || true)
fi

REMOTE_TYPE="${BACKUP_REMOTE_TYPE:-none}"
FILE_BASENAME=$(basename "$BACKUP_FILE")

echo "[+] Initiating offsite replication for: $FILE_BASENAME"

case "$REMOTE_TYPE" in
    s3)
        S3_BUCKET="${BACKUP_S3_BUCKET:-}"
        if [ -z "$S3_BUCKET" ]; then
            echo "[-] Error: BACKUP_S3_BUCKET is required when BACKUP_REMOTE_TYPE=s3" >&2
            bash deployment/scripts/send-alert.sh WARNING "Offsite Sync Error" "BACKUP_S3_BUCKET is not set."
            exit 1
        fi
        
        ENDPOINT_FLAG=""
        if [ -n "${BACKUP_S3_ENDPOINT:-}" ]; then
            ENDPOINT_FLAG="--endpoint-url ${BACKUP_S3_ENDPOINT}"
        fi

        echo "[+] Uploading $FILE_BASENAME to $S3_BUCKET..."
        # shellcheck disable=SC2086
        if aws s3 cp "$BACKUP_FILE" "${S3_BUCKET}/${FILE_BASENAME}" $ENDPOINT_FLAG; then
            echo "[+] Successfully synchronized to S3 storage: ${S3_BUCKET}/${FILE_BASENAME}"
        else
            echo "[-] Failed to upload backup to S3 storage!" >&2
            bash deployment/scripts/send-alert.sh CRITICAL "Offsite Backup Upload Failed" "Failed to copy $FILE_BASENAME to $S3_BUCKET"
            exit 1
        fi
        ;;

    rclone)
        RCLONE_DEST="${BACKUP_RCLONE_DEST:-}"
        if [ -z "$RCLONE_DEST" ]; then
            echo "[-] Error: BACKUP_RCLONE_DEST is required when BACKUP_REMOTE_TYPE=rclone" >&2
            exit 1
        fi
        echo "[+] Syncing $FILE_BASENAME via rclone to $RCLONE_DEST..."
        if rclone copy "$BACKUP_FILE" "$RCLONE_DEST"; then
            echo "[+] Successfully synchronized via rclone to $RCLONE_DEST"
        else
            echo "[-] Failed to upload backup via rclone!" >&2
            bash deployment/scripts/send-alert.sh CRITICAL "Rclone Backup Failed" "Failed to copy $FILE_BASENAME to $RCLONE_DEST"
            exit 1
        fi
        ;;

    scp)
        REMOTE_HOST="${BACKUP_REMOTE_HOST:-}"
        REMOTE_USER="${BACKUP_REMOTE_USER:-}"
        REMOTE_PATH="${BACKUP_REMOTE_PATH:-/var/backups/rbg_technologies}"
        SSH_KEY="${BACKUP_SSH_KEY:-~/.ssh/id_rsa}"

        if [ -z "$REMOTE_HOST" ] || [ -z "$REMOTE_USER" ]; then
            echo "[-] Error: BACKUP_REMOTE_HOST and BACKUP_REMOTE_USER required for scp" >&2
            exit 1
        fi

        echo "[+] Transferring $FILE_BASENAME to ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}..."
        if scp -i "$SSH_KEY" -o StrictHostKeyChecking=no "$BACKUP_FILE" "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/"; then
            echo "[+] Successfully copied backup to remote server via SCP."
        else
            echo "[-] SCP backup transfer failed!" >&2
            bash deployment/scripts/send-alert.sh CRITICAL "SCP Backup Failed" "Failed to copy $FILE_BASENAME to $REMOTE_HOST"
            exit 1
        fi
        ;;

    none)
        echo "[*] Notice: Remote offsite backup is currently set to 'none'."
        echo "    To enable remote backup replication, configure BACKUP_REMOTE_TYPE in .env.production."
        ;;

    *)
        echo "[-] Unknown BACKUP_REMOTE_TYPE: $REMOTE_TYPE" >&2
        exit 1
        ;;
esac

exit 0
