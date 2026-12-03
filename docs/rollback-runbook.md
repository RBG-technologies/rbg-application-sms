# RBG Technologies / RBG Institute Student Management System
## Production Rollback Runbook

**Document ID**: `RUNBOOK-ROL-001`  
**Current System Version**: `v1.1.0`  

---

### 1. When to Initiate Rollback

Rollback MUST be initiated immediately if any of the following conditions occur after deployment:
1. **Backend Health Check Failure**: `/actuator/health` does not return `{"status":"UP"}` within 90 seconds.
2. **Smoke Test Failure**: One or more endpoint tests in `smoke-test.sh` fail.
3. **Severe Application Errors**: HTTP 500 error rate spikes above 1% in Nginx or Spring Boot logs.
4. **Critical Business Regression**: Core operations (Student registration, Fee payment recording, Attendance marking, or Exam submission) throw unhandled exceptions.
5. **Database Deadlocks / Connection Pool Exhaustion**: High connection leak warnings or persistent transaction deadlocks.

---

### 2. Identifying Previous Stable Version

Before rolling back, identify the previous known good commit and recovery snapshot:
```bash
# View deployment audit history:
tail -n 10 deployment/deployment-audit.log

# List available database recovery snapshots:
ls -lh backups/*.sql.gz
```

---

### 3. Application Rollback Procedure

#### Automated Non-Interactive Rollback:
```bash
# Reverts container images and verifies health without touching the database:
bash deployment/scripts/rollback.sh --auto
```

#### Full Rollback (Application + Database Restoration):
> [!CAUTION]
> **Database Rollback Caution**: Restoring a database snapshot reverts all data created since the snapshot. Only execute database restoration if a destructive schema change or data corruption occurred!

```bash
# Reverts containers and restores the latest pre-deployment database backup:
bash deployment/scripts/rollback.sh --auto --with-db
```

#### Interactive Rollback:
```bash
bash deployment/scripts/rollback.sh
# Prompts whether to restore the database recovery snapshot.
```

---

### 4. Database Backward Compatibility & Schema Considerations

- **Flyway Invariant**: All Flyway migrations MUST follow the **Expand-Contract** strategy.
- When rolling back application code from Version B to Version A:
  - If Version B introduced additive migrations (new columns with default values, new tables, or new indexes like Flyway `V27`), the previous application version Version A can safely run against the migrated schema without rolling back the database.
  - If Version B executed destructive alterations, database restoration from the pre-deployment snapshot is mandatory.

---

### 5. Post-Rollback Verification

Once rollback completes:
1. **Verify Health**:
   ```bash
   bash deployment/scripts/health-check.sh
   # Must return HEALTH_STATUS: PASS
   ```
2. **Run Smoke Tests**:
   ```bash
   bash deployment/scripts/smoke-test.sh
   # Must report all tests PASS
   ```
3. **Verify Audit Trail**:
   ```bash
   tail -n 1 deployment/deployment-audit.log
   # Expected: [TIMESTAMP] ACTION=ROLLBACK STATUS=ROLLBACK_SUCCESS DURATION=...
   ```

---

### 6. Incident Communication & Post-Mortem Protocol

1. **Notify Management & Staff**: Send alert via `deployment/scripts/send-alert.sh` notifying team that rollback was executed and the previous stable version is serving traffic.
2. **Lock Deployment Pipeline**: Do not retry deployment without identifying root cause.
3. **Collect Diagnostics**:
   ```bash
   docker compose -f docker-compose.prod.yml logs --tail 200 backend > /tmp/failed-deployment-backend.log
   ```
4. **Schedule Incident Post-Mortem**: Document root cause, failure mode, and mitigation in `documentation/operations/incident-response.md`.
