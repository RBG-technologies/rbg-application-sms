# RBG Technologies — Production Database & File Restore Runbook

## 1. Safety Rules

> [!CAUTION]
> **CRITICAL PRODUCTION SAFETY RULES**:
> 1. **NEVER** run restore tests directly against the live production database (`rbg_technologies`).
> 2. **ALWAYS** test restores first in an isolated temporary database or test container.
> 3. **ALWAYS** take a fresh pre-restore database backup before attempting any production data restoration.

---

## 2. Restore Drill / Non-Destructive Testing

Before restoring on production, verify the backup archive using the automated isolated drill script:

```bash
bash deployment/scripts/test-restore.sh [path_to_backup.sql.gz]
```

### What this script verifies:
1. Creates an isolated database (`rbg_technologies_restore_test`).
2. Restores the SQL dump into the temporary database.
3. Queries record counts for:
   - `users`
   - `students`
   - `courses`
   - `batches`
   - `attendance`
   - `student_fees`
   - `payments`
   - `exams`
   - `system_settings`
   - `audit_logs`
4. Cleans up the temporary database automatically.
5. Verifies data integrity without touching production.

---

## 3. Production Restoration Procedure

Follow this procedure if the production database suffers data corruption or catastrophic failure:

### Step 1: Stop Traffic to Backend
Prevent partial writes and race conditions during database restore:
```bash
docker compose -f docker-compose.prod.yml stop backend
```

### Step 2: Create Pre-Restoration Snapshot
Even in a damaged state, preserve the current database:
```bash
docker compose -f docker-compose.prod.yml exec -T mysql \
  mysqldump -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" --default-character-set=utf8mb4 "${MYSQL_DATABASE}" | \
  gzip > "backups/pre_restore_snapshot_$(date +%Y%m%d_%H%M%S).sql.gz"
```

### Step 3: Stream and Restore Verified Backup
```bash
gunzip -c backups/rbg_technologies_YYYY-MM-DD_HHMMSS_tier.sql.gz | \
  docker compose -f docker-compose.prod.yml exec -T mysql \
  mysql -u"${MYSQL_USER}" -p"${MYSQL_PASSWORD}" "${MYSQL_DATABASE}"
```

### Step 4: Restore Student Documents & Photos
```bash
docker compose -f docker-compose.prod.yml exec -T backend \
  tar -xzf - -C /app < backups/rbg_uploads_YYYY-MM-DD_HHMMSS_tier.tar.gz
```

### Step 5: Start Backend Service
```bash
docker compose -f docker-compose.prod.yml start backend
```

### Step 6: Verify Backend Health & Flyway
```bash
# Verify backend reaches UP status
curl -k http://localhost:8080/actuator/health

# Check logs for Flyway migration validation
docker compose -f docker-compose.prod.yml logs --tail 30 backend
```

### Step 7: Run Post-Restoration Smoke Tests
```bash
bash deployment/scripts/smoke-test.sh
```
