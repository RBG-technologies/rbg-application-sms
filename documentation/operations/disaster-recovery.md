# RBG Technologies — Disaster Recovery (DR) Plan & Procedure

## 1. Disaster Recovery Overview

This runbook outlines the step-by-step cold-server recovery process if the production server, cloud provider datacenter, or primary storage experiences complete failure.

```text
SERVER FAILURE
      ↓
Provision Fresh Ubuntu LTS Cloud VPS
      ↓
Execute Server Hardening: sudo bash deployment/scripts/setup-server.sh
      ↓
Clone Approved Repository & Configure .env.production
      ↓
Fetch Latest Verified Backup from Offsite Storage
      ↓
Execute DR Script: bash deployment/scripts/disaster-recovery.sh
      ↓
Initialize SSL/TLS: bash deployment/scripts/init-ssl.sh
      ↓
Update DNS A-Record to New Public IP
      ↓
Execute Smoke Tests & Declare Production Restored
```

---

## 2. Recovery Metrics

- **Target RPO (Recovery Point Objective)**: **24 Hours** (maximum expected data loss based on daily automated backups).
- **Target RTO (Recovery Time Objective)**: **< 2 Hours** (including fresh VM provisioning, Docker setup, database restoration, and DNS update).
- **Tested Restore Execution Time**: **~ 12–25 seconds** for database stream, Flyway initialization, and container startup.

---

## 3. Step-by-Step Bare-Metal Recovery Procedure

### Step 1: Provision Replacement Server
- Deploy an Ubuntu 22.04 / 24.04 LTS VPS (minimum 2 vCPU, 4GB RAM, 40GB SSD) on any cloud provider (AWS, DigitalOcean, Hetzner, Linode, Azure).

### Step 2: Server Hardening & Tooling
SSH into the server and run the automated hardening script:
```bash
git clone https://github.com/rbg-technologies/sms-application.git /home/ubuntu/app
cd /home/ubuntu/app
sudo bash deployment/scripts/setup-server.sh
```

### Step 3: Configure Production Secrets
```bash
cp .env.production.example .env.production
chmod 600 .env.production
nano .env.production
```
*Populate with the institute's production credentials and database passwords.*

### Step 4: Fetch Latest Backup from Offsite Storage
If using S3 / Cloudflare R2:
```bash
mkdir -p backups
aws s3 cp s3://rbg-institute-backups/production/ backups/ --recursive --exclude "*" --include "*latest*"
```

### Step 5: Execute Automated Disaster Recovery
Run the recovery orchestrator:
```bash
bash deployment/scripts/disaster-recovery.sh backups/rbg_technologies_YYYY-MM-DD_HHMMSS_tier.sql.gz
```
The script will:
1. Build production Docker images.
2. Start MySQL and wait for healthcheck.
3. Stream the SQL dump into the new MySQL container.
4. Restore student uploads archive.
5. Launch Spring Boot backend and validate Flyway migrations.
6. Launch Nginx frontend.
7. Run the automated smoke test suite.

### Step 6: Initialize SSL & Update DNS
1. Point DNS A-record to the replacement server's public IP.
2. Issue Let's Encrypt certificate:
   ```bash
   bash deployment/scripts/init-ssl.sh
   ```

### Step 7: Verify Production Go-Live
```bash
bash deployment/scripts/health-check.sh
bash deployment/scripts/smoke-test.sh
```
