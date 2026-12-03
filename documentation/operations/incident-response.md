# RBG Technologies — Production Incident Response Playbook

## 1. Incident Response Triage Protocol

When an incident occurs:
1. **Acknowledge**: Record the alert in `deployment/logs/alerts.log`.
2. **Assess Impact**: Is the entire application down, or is a specific subsystem (e.g. exams or payments) affected?
3. **Isolate**: Prevent cascade failure; do not execute hasty destructive commands (`docker compose down -v`, `DROP DATABASE`, `rm -rf`).
4. **Remediate**: Follow the appropriate playbook below.
5. **Verify**: Run `bash deployment/scripts/health-check.sh`.
6. **Post-Mortem**: Document root cause and preventative action.

---

## 2. Playbook 1: Application Down (HTTP 502 / Connection Refused)

### Symptoms
- Users unable to access website.
- Nginx returns `502 Bad Gateway` or `Connection Refused`.

### Diagnostic Steps
```bash
# Step 1: Check container states
docker compose -f docker-compose.prod.yml ps

# Step 2: Check backend logs for fatal exception or out-of-memory error
docker compose -f docker-compose.prod.yml logs --tail 100 backend

# Step 3: Check Nginx error log
docker compose -f docker-compose.prod.yml logs --tail 50 frontend
```

### Remediation
1. If backend crashed due to out-of-memory:
   ```bash
   docker compose -f docker-compose.prod.yml restart backend
   ```
2. If Nginx crashed:
   ```bash
   docker compose -f docker-compose.prod.yml restart frontend
   ```
3. If issue persists, check MySQL database connectivity:
   ```bash
   docker compose -f docker-compose.prod.yml exec mysql mysqladmin ping -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}"
   ```

---

## 3. Playbook 2: Database Down / Communications Link Failure

### Symptoms
- Backend actuator reports `{"status":"DOWN"}`.
- Backend logs show `CommunicationsException: Communications link failure`.

### Diagnostic Steps
```bash
# Check MySQL container state
docker compose -f docker-compose.prod.yml ps mysql

# Inspect MySQL error logs
docker compose -f docker-compose.prod.yml logs --tail 50 mysql

# Check host disk space (MySQL crashes if disk is 100% full)
df -h
```

### Remediation
1. If disk is 100% full, follow [Playbook 3: Server Disk Full](#4-playbook-3-server-disk-full).
2. If MySQL stopped unexpectedly, restart MySQL container:
   ```bash
   docker compose -f docker-compose.prod.yml restart mysql
   ```
3. Once MySQL is healthy, restart backend to re-establish connection pool:
   ```bash
   docker compose -f docker-compose.prod.yml restart backend
   ```

---

## 4. Playbook 3: Server Disk Full (>= 90%)

### Symptoms
- Alert received: `[CRITICAL] Disk Critically Full`.
- MySQL stops accepting transactions.
- Log writes fail.

### Diagnostic Steps
```bash
# Identify disk usage by mount point
df -h

# Check Docker space consumption
docker system df
```

### Safe Remediation Steps
1. Clean old unused Docker build caches and dangling images:
   ```bash
   docker image prune -f
   docker builder prune -f
   ```
2. Clean rotated system logs older than 7 days:
   ```bash
   sudo journalctl --vacuum-time=7d
   ```
3. Prune old backups past retention:
   ```bash
   # Daily backups older than 14 days
   find backups/ -type f -name "*_daily.*" -mtime +14 -exec rm -f {} \;
   ```
4. Verify disk space recovered:
   ```bash
   df -h
   ```

> [!CAUTION]
> **NEVER** run `docker system prune -a --volumes` as this will delete persistent MySQL data and file upload volumes!

---

## 5. Playbook 4: Automated Backup Failure

### Symptoms
- Alert received: `[CRITICAL] Database Backup Failed`.
- `monitor-system.sh` alerts `Stale Database Backup (> 26h)`.

### Diagnostic Steps
```bash
# Inspect backup failure log
cat deployment/logs/backup.log | tail -n 50

# Verify MySQL container responsiveness
docker compose -f docker-compose.prod.yml ps mysql

# Check disk space in backup destination
df -h backups/
```

### Remediation
1. Execute manual backup to capture immediate recovery point:
   ```bash
   bash deployment/scripts/backup-all.sh
   ```
2. Verify created backup:
   ```bash
   bash deployment/scripts/verify-backup.sh backups/rbg_technologies_latest.sql.gz
   ```
3. Inspect `crontab -l` to verify cron daemon is active.
