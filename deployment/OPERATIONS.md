# RBG Technologies / RBG Institute Student Management System
## Production Operations Manual & Runbook

**Application**: RBG Technologies Student Management System  
**Release Version**: `v1.0.0`  
**Target Environment**: Ubuntu 22.04 / 24.04 LTS (Docker & Docker Compose)

---

## Table of Contents
1. [Architecture Overview](#1-architecture-overview)
2. [Prerequisites & Initial Server Hardening](#2-prerequisites--initial-server-hardening)
3. [Domain & DNS Setup](#3-domain--dns-setup)
4. [Environment Configuration & Secret Management](#4-environment-configuration--secret-management)
5. [SSL/TLS Setup with Let's Encrypt](#5-ssltls-setup-with-lets-encrypt)
6. [Deployment Procedures](#6-deployment-procedures)
7. [Day-to-Day Operations & Service Management](#7-day-to-day-operations--service-management)
8. [Database Backup & Recovery](#8-database-backup--recovery)
9. [Rollback Plan](#9-rollback-plan)
10. [Health Checks & Smoke Testing](#10-health-checks--smoke-testing)
11. [Monitoring & Resource Management](#11-monitoring--resource-management)
12. [Security & Compliance Checklist](#12-security--compliance-checklist)

---

## 1. Architecture Overview

The production system runs as a containerized stack managed by Docker Compose on an isolated bridge network:

```text
                    INTERNET
                       │
                       ▼
                 DOMAIN + HTTPS (Port 443 / TLS 1.2 & 1.3)
                       │
                       ▼
            NGINX (Reverse Proxy & SPA Web Server)
                       │
              ┌────────┴────────┐
              ▼                 ▼
         React Frontend     Spring Boot 3.3 (Port 8080 - Internal)
                                │
                                ▼
                              MySQL 8.0 (Port 3306 - Internal)
```

### Security Boundaries:
- **Publicly Accessible Ports**:
  - `22/tcp` (SSH)
  - `80/tcp` (HTTP - ACME verification and permanent 301 redirect to HTTPS)
  - `443/tcp` (HTTPS - TLS encrypted traffic)
- **Shielded Internal Services (NO Public Exposure)**:
  - MySQL `3306` (Available only on Docker network `rbg_prod_network`)
  - Spring Boot `8080` (Available only via Nginx reverse proxy on `rbg_prod_network`)

---

## 2. Prerequisites & Initial Server Hardening

### Hardware Requirements
- **OS**: Ubuntu 22.04 LTS or 24.04 LTS
- **CPU**: 2 vCPU minimum
- **RAM**: 4 GB minimum (8 GB recommended)
- **Disk**: 40 GB SSD minimum

### Automated Server Hardening
Execute the provided server setup script as `root` or with `sudo`:
```bash
sudo bash deployment/scripts/setup-server.sh
```

### What this script configures:
1. **System Updates**: Installs latest security patches and packages.
2. **Firewall (UFW)**:
   - `ufw default deny incoming`
   - `ufw allow 22/tcp` (SSH)
   - `ufw allow 80/tcp` (HTTP)
   - `ufw allow 443/tcp` (HTTPS)
   - `ufw deny 3306/tcp` (Blocks external MySQL access)
   - `ufw deny 8080/tcp` (Blocks external Spring Boot access)
3. **Automatic Security Updates**: Enables Debian unattended upgrades.
4. **Docker Engine**: Installs official Docker CE and Docker Compose plugin.
5. **Log Rotation**: Configures global `/etc/docker/daemon.json` with 20MB / 5 file limit.

---

## 3. Domain & DNS Setup

Point your institute domain (e.g. `sms.rbginstitute.com`) to your server's public IP:

| Type | Host | Points to | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `sms` (or `@`) | `<YOUR_SERVER_PUBLIC_IP>` | 300 |

Verify DNS propagation before requesting SSL certificates:
```bash
dig +short sms.rbginstitute.com
# Expected output: <YOUR_SERVER_PUBLIC_IP>
```

---

## 4. Environment Configuration & Secret Management

Create `.env.production` on the production server. **NEVER commit `.env.production` to Git!**

```bash
cp .env.production.example .env.production
chmod 600 .env.production
```

Generate strong, high-entropy secrets using OpenSSL:
```bash
# Generate 64-character hex JWT secret:
openssl rand -hex 32

# Generate strong database password:
openssl rand -base64 24
```

Edit `.env.production` and configure:
```ini
DOMAIN_NAME=sms.rbginstitute.com
CERTBOT_EMAIL=admin@rbginstitute.com
APP_FRONTEND_URL=https://sms.rbginstitute.com

MYSQL_DATABASE=rbg_technologies
MYSQL_USER=rbg_prod_user
MYSQL_PASSWORD=<YOUR_GENERATED_DB_PASSWORD>
MYSQL_ROOT_PASSWORD=<YOUR_GENERATED_ROOT_PASSWORD>
TIMEZONE=UTC

SPRING_PROFILES_ACTIVE=prod
JWT_SECRET=<YOUR_GENERATED_64_CHAR_HEX_SECRET>
JWT_EXPIRATION_MS=86400000

INITIAL_ADMIN_USERNAME=admin
INITIAL_ADMIN_PASSWORD=<YOUR_STRONG_ADMIN_PASSWORD>
INITIAL_ADMIN_EMAIL=admin@rbginstitute.com
SEED_DEMO_USERS=false

UPLOAD_DIR=/app/uploads
```

---

## 5. SSL/TLS Setup with Let's Encrypt

Issue Let's Encrypt certificates using the automated SSL initialization script:
```bash
bash deployment/scripts/init-ssl.sh
```

### Certificate Renewal
- The `certbot` container runs continuously in `docker-compose.prod.yml` and checks for renewal every 12 hours.
- Certificates are automatically renewed 30 days before expiration without manual intervention.

---

## 6. Deployment Procedures

### Standard Production Deployment
Run the automated deployment script:
```bash
bash deployment/scripts/deploy.sh
```

### Manual Step-by-Step Procedure:
1. **Pre-deployment Database Backup**:
   ```bash
   bash deployment/scripts/backup.sh
   ```
2. **Pull Approved Code**:
   ```bash
   git pull origin master
   ```
3. **Build Containers**:
   ```bash
   docker compose -f docker-compose.prod.yml build
   ```
4. **Deploy Stack**:
   ```bash
   docker compose -f docker-compose.prod.yml up -d
   ```
5. **Verify Service Health**:
   ```bash
   docker compose -f docker-compose.prod.yml ps
   curl -k https://sms.rbginstitute.com/actuator/health
   ```

---

## 7. Day-to-Day Operations & Service Management

### Check Container Status
```bash
docker compose -f docker-compose.prod.yml ps
```

### Stream Live Logs
```bash
# All services
docker compose -f docker-compose.prod.yml logs -f

# Backend logs only
docker compose -f docker-compose.prod.yml logs -f backend

# Nginx access & error logs
docker compose -f docker-compose.prod.yml logs -f frontend

# MySQL logs
docker compose -f docker-compose.prod.yml logs -f mysql
```

### Restart Services (Zero Data Loss)
```bash
docker compose -f docker-compose.prod.yml restart
```

### Stop Services
```bash
# Safe stop - Preserves all database volumes and uploads
docker compose -f docker-compose.prod.yml down
```

> [!CAUTION]
> **CRITICAL DATA SAFETY WARNING**:
> **NEVER** run `docker compose down -v`. The `-v` flag destroys all persistent volumes (`rbg_prod_mysql_data` and `rbg_prod_uploads`), causing permanent data loss!

---

## 8. Database Backup & Recovery (Phase 16 Subsystem)

### Automated Multi-Tier Backup Execution
Create an on-demand, verified database and student uploads backup:
```bash
bash deployment/scripts/backup-all.sh
```
- Performs online, non-locking consistent MySQL dump (`--single-transaction --quick --routines --triggers`).
- Archives persistent student documents & photos from the uploads volume.
- Performs deep verification (`verify-backup.sh`) verifying gzip integrity and all 12 core tables.
- Synchronizes backup offsite via `sync-remote-backup.sh` (S3/R2/B2/SFTP).
- Enforces tiered retention:
  - Daily backups: 14 days
  - Weekly Sunday snapshots: 4 weeks
  - Monthly 1st-of-month snapshots: 3 months
- Records metadata in `backups/backup-metadata.json`.

### Automated Daily Cron Job
```bash
crontab -e
```
Add:
```cron
# RBG Technologies Daily Backup & Offsite Sync at 02:00 AM UTC
0 2 * * * cd /home/ubuntu/app && bash deployment/scripts/backup-all.sh >> /var/log/rbg_backup.log 2>&1
```

### Deep Backup Integrity Verification
```bash
bash deployment/scripts/verify-backup.sh backups/rbg_technologies_YYYY-MM-DD_HHMMSS_tier.sql.gz
```

### Isolated Restore Drill (Non-Destructive Safety Test)
Verify backup contents in a safe, temporary database without modifying production:
```bash
bash deployment/scripts/test-restore.sh [path_to_backup.sql.gz]
```

### Live Production Database Restoration Procedure
To restore the live production database in case of data corruption:
```bash
# 1. Stop backend to prevent incoming writes
docker compose -f docker-compose.prod.yml stop backend

# 2. Take emergency pre-restore snapshot
docker compose -f docker-compose.prod.yml exec -T mysql \
  mysqldump -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" --default-character-set=utf8mb4 "${MYSQL_DATABASE}" | \
  gzip > "backups/emergency_pre_restore_$(date +%Y%m%d_%H%M%S).sql.gz"

# 3. Stream and restore verified backup
gunzip -c backups/rbg_technologies_YYYY-MM-DD_HHMMSS_tier.sql.gz | \
  docker compose -f docker-compose.prod.yml exec -T mysql \
  mysql -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" "${MYSQL_DATABASE}"

# 4. Restore student uploads
docker compose -f docker-compose.prod.yml exec -T backend \
  tar -xzf - -C /app < backups/rbg_uploads_YYYY-MM-DD_HHMMSS_tier.tar.gz

# 5. Restart backend and run health checks
docker compose -f docker-compose.prod.yml start backend
bash deployment/scripts/health-check.sh
```

---

## 9. Rollback & Disaster Recovery (DR)

### Application Version Rollback
If a code deployment fails health checks:
```bash
bash deployment/scripts/rollback.sh
```

### Cold Bare-Metal Disaster Recovery
If the server, cloud provider, or volume fails completely, recover on a fresh server:
```bash
bash deployment/scripts/disaster-recovery.sh [path_to_backup.sql.gz]
```
- Restores database and student uploads.
- Builds and starts production containers.
- Validates Flyway migrations.
- Executes full smoke test suite.

---

## 10. Health Checks & System Monitoring

### Continuous Monitoring Daemon
Run continuous system and resource monitoring (Cron every 5 minutes):
```bash
bash deployment/scripts/monitor-system.sh
```
- Monitors container states (`running` vs `restarting`/`stopped`).
- Enforces 3-tier disk warning levels: **70% Warning**, **80% High Warning**, **90% Critical**.
- Monitors RAM usage (< 250MB free warning).
- Alerts if latest backup is older than 26 hours or missing.
- Dispatches alerts via `send-alert.sh` (Webhook / Email / Log) with 60-minute cooldown deduplication.

### Lightweight Health Probe
```bash
bash deployment/scripts/health-check.sh
# Returns: HEALTH_STATUS: PASS or FAIL with diagnostic reason
```

### Automated Smoke Testing
```bash
bash deployment/scripts/smoke-test.sh
```

---

## 11. Monitoring & Resource Management Commands

### Live Container Resource Utilization
```bash
docker stats --no-stream
```

### Host Disk & Memory
```bash
df -h
free -h
```

### Detailed Operations Manuals
Detailed operational guides are available under `documentation/operations/`:
- [Backup Guide](../documentation/operations/backup.md)
- [Restore Runbook](../documentation/operations/restore.md)
- [Monitoring Manual](../documentation/operations/monitoring.md)
- [Disaster Recovery Plan](../documentation/operations/disaster-recovery.md)
- [Incident Response Playbooks](../documentation/operations/incident-response.md)


---

## 12. Security & Compliance Checklist

- [x] SSH key authentication enabled; root SSH password login disabled.
- [x] UFW firewall active; only ports 22, 80, and 443 are open.
- [x] MySQL port 3306 not exposed to public host network.
- [x] Spring Boot port 8080 not exposed to public host network.
- [x] TLS 1.2 and TLS 1.3 enforced with strong cipher suites.
- [x] HSTS and security headers active (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
- [x] Passwords and JWT secret hashed/salted, never committed to Git.
- [x] Demo staff/student accounts disabled in production (`SEED_DEMO_USERS=false`).
- [x] Container log rotation configured (20MB / 5 files).
- [x] Database volume `rbg_prod_mysql_data` and uploads volume `rbg_prod_uploads` mapped for persistence.
