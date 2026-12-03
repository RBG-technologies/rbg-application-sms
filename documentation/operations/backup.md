# RBG Technologies — Production Backup Guide

## 1. Overview & Strategy

The backup subsystem ensures that all business-critical student records, academic progress, examination attempts, fee ledgers, and audit logs are safely preserved and recoverable.

```text
Production Server
      │
      ├── MySQL 8.0 (rbg_technologies)
      │        │
      │        ▼ (Online mysqldump)
      ├── Local Encrypted Archive: /var/backups/rbg_technologies
      │        │
      │        ▼ (sync-remote-backup.sh)
      └── External Offsite Storage (S3 / Cloudflare R2 / MinIO / SFTP)
```

---

## 2. Recovery Objectives

- **Recovery Point Objective (RPO)**: **24 hours** (standard daily backup at 02:00 AM UTC). Potential data loss is bounded to at most 24 hours.
- **Recovery Time Objective (RTO)**: **< 15 minutes** for container restoration, and **< 2 hours** for full bare-metal server recovery.

---

## 3. Tiered Retention Policy

Backups are categorized into tiers with automatic pruning:

| Backup Tier | Frequency | Snapshot Timing | Retention Window | Archive Pattern |
| :--- | :--- | :--- | :--- | :--- |
| **Daily** | Everyday | 02:00 AM UTC | **14 Days** | `*_daily.sql.gz` |
| **Weekly** | Weekly | Sunday 02:00 AM | **4 Weeks** (28 days) | `*_weekly.sql.gz` |
| **Monthly** | Monthly | 1st of Month 02:00 AM | **3 Months** (90 days) | `*_monthly.sql.gz` |

> [!IMPORTANT]
> The automated cleanup rule enforces a safety invariant: **It will never delete the newest or only remaining valid backup**, even if timestamps exceed retention windows.

---

## 4. Backup Execution

### Automated Backup Command
```bash
bash deployment/scripts/backup-all.sh
```

### What `backup-all.sh` performs:
1. **Online Non-Locking Dump**: Executes `mysqldump` with `--single-transaction --quick --routines --triggers --default-character-set=utf8mb4`.
2. **Compression**: Compresses stream using `gzip` (`.sql.gz`).
3. **Uploads Archive**: Archives student documents and photos from the persistent volume (`rbg_uploads_*.tar.gz`).
4. **Deep Verification**: Calls `verify-backup.sh` to confirm gzip validity and presence of all 12 core tables.
5. **Offsite Synchronization**: Calls `sync-remote-backup.sh` to copy archives to S3/B2/R2/SFTP.
6. **Tiered Pruning**: Enforces retention limits.
7. **Metadata Recording**: Updates `backups/backup-metadata.json`.

---

## 5. Automated Cron Scheduling

Configure automated daily execution during low-traffic institute hours (02:00 AM):

```bash
crontab -e
```

Add the scheduled job:
```cron
# RBG Technologies Daily Production Backup & Offsite Sync at 02:00 AM
0 2 * * * cd /home/ubuntu/app && bash deployment/scripts/backup-all.sh >> /var/log/rbg_backup.log 2>&1
```

---

## 6. Offsite / Remote Storage Configuration

Configure destination in `.env.production`:

```ini
# S3 / Cloudflare R2 / MinIO
BACKUP_REMOTE_TYPE=s3
BACKUP_S3_BUCKET=s3://rbg-institute-backups/production
BACKUP_S3_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com

# Or SCP / SFTP to secondary server
# BACKUP_REMOTE_TYPE=scp
# BACKUP_REMOTE_HOST=backup.institute-storage.internal
# BACKUP_REMOTE_USER=backupuser
# BACKUP_SSH_KEY=/home/ubuntu/.ssh/backup_id_rsa
```

---

## 7. Security Standards

1. Backups are stored with file permissions `chmod 600` (read/write only by root/deployer).
2. Backups directory is excluded from Nginx and public web server roots.
3. Database passwords and credentials are never logged or stored in plain-text dump files.
4. `.env.production` and `backups/` are strictly ignored by `.gitignore`.
