# RBG Technologies / RBG Institute Student Management System
## Production Incident Response Runbook (v1.0.0)

**Document ID**: `IRP-OPS-001`  
**Classification**: `Production Operations & Disaster Response`

---

### 1. Ten-Step Incident Lifecycle

When an unexpected incident or system anomaly occurs in production, follow this disciplined 10-step protocol:

```text
  1. Detect       → Automated monitoring alarm, actuator health failure, or staff ticket
        ↓
  2. Assess       → Determine severity tier (Critical, High, Medium, Low) and blast radius
        ↓
  3. Contain      → Mitigate immediate damage (enable maintenance page, isolate network, roll back)
        ↓
  4. Backup       → Take an immediate snapshot / backup of database and current system state
        ↓
  5. Investigate  → Analyze application logs, audit trail, query metrics, and system metrics
        ↓
  6. Fix          → Develop targeted, minimal hotfix adhering strictly to backward compatibility
        ↓
  7. Test         → Validate hotfix against automated test suite and regression tests
        ↓
  8. Deploy       → Deploy hotfix via CI/CD staging pipeline followed by controlled prod release
        ↓
  9. Verify       → Execute smoke tests, confirm actuator health, and monitor error rates
        ↓
 10. Document     → Publish Post-Mortem / Root Cause Analysis (RCA) within 24 hours
```

---

### 2. Incident Severity Classification

| Severity Level | Definition | Target Response (SLA) | Target Resolution | Escalation Path |
| :--- | :--- | :--- | :--- | :--- |
| **SEV-1 (Critical)** | Complete system outage, database unavailability, or confirmed security breach | < 15 minutes | < 2 hours | Lead DevOps + Lead Backend + Director |
| **SEV-2 (High)** | Major business feature non-functional (e.g., login failure, payment recording broken) | < 30 minutes | < 4 hours | Senior Backend / Frontend Engineers |
| **SEV-3 (Medium)** | Minor feature failure with available operational workaround (e.g., Excel export error) | < 2 hours | < 24 hours | On-call Software Engineer |
| **SEV-4 (Low)** | Cosmetic UI anomaly, typo, minor report formatting inconsistency | < 1 business day | Next sprint | Development Team |

---

### 3. Scenario-Specific Response Procedures

#### Scenario A: Complete Application Outage (SEV-1)
1. **Detect**: Alert from monitoring daemon or continuous HTTP 502/503 responses.
2. **Contain**:
   - Check host resource exhaustion: `docker stats`, `df -h`.
   - If backend is crashed, review crash log: `docker compose logs --tail=200 backend`.
   - If crash is related to the latest deployment, execute automated rollback immediately:
     ```bash
     bash deployment/scripts/rollback.sh --auto
     ```
3. **Verify**: Test Actuator health probe:
   ```bash
   curl -f http://localhost:8080/actuator/health || exit 1
   ```

#### Scenario B: Database Corruption or Accidental Data Deletion (SEV-1)
1. **Contain**: Immediately place application into read-only maintenance mode:
   - Temporarily route Nginx traffic to a static maintenance page.
2. **Snapshot**: Capture current data directory before any recovery attempts:
   ```bash
   docker exec -t rbg_db mysqldump -u rbg_user -p rbg_technologies > /backups/pre-recovery-snapshot.sql
   ```
3. **Restore**:
   - Locate the most recent verified backup file in `/backups/daily/`.
   - Restore database:
     ```bash
     bash deployment/scripts/restore.sh /backups/daily/backup_YYYY-MM-DD.sql.gz
     ```
4. **Verify**: Run database integrity check and verify row counts on critical tables (`students`, `payments`, `attendance`).
5. **Resume**: Remove maintenance page and restore normal application routing.

#### Scenario C: Suspected Security Breach or Credential Stuffing (SEV-1)
1. **Contain**:
   - Check `LoginAttemptService` logs and `audit_logs` table for abnormal IP ranges.
   - If an IP is conducting distributed credential guessing, block the IP range at the Nginx reverse proxy level or firewall (`ufw deny from <IP>`).
2. **Audit**:
   - Query `audit_logs` for any unauthorized privilege escalations or configuration alterations:
     ```sql
     SELECT * FROM audit_logs WHERE created_at >= NOW() - INTERVAL 4 HOUR ORDER BY created_at DESC;
     ```
3. **Rotate Secrets**:
   - Immediately rotate `JWT_SECRET`, database passwords, and super-admin credentials in the environment configuration.
   - Force global user session logout by invalidating existing refresh tokens (`UPDATE refresh_tokens SET revoked = 1;`).

---

### 4. Post-Mortem & Root Cause Analysis (RCA) Format

Every SEV-1 and SEV-2 incident requires a published Post-Mortem document within 24 hours containing:
1. **Incident Summary**: Date, duration, severity, impact description.
2. **Timeline of Events**: Chronological breakdown from detection to resolution.
3. **Root Cause**: The fundamental technical or procedural cause of the failure.
4. **Resolution Summary**: Action taken to restore service.
5. **Corrective & Preventative Actions**: Concrete tasks assigned to prevent recurrence.
