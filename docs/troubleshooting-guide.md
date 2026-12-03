# RBG Technologies / RBG Institute Student Management System
## Production Troubleshooting & Diagnostic Guide (v1.0.0)

**Document ID**: `TSG-OPS-001`  
**Classification**: `Production Operations & Triage`  
**System Architecture**: `Nginx Reverse Proxy -> React Vite Frontend -> Spring Boot Backend -> MySQL 8.0`

---

### Quick Diagnostic Matrix

| Issue Symptom | Most Probable Cause | First Diagnostic Step | Primary Fix |
| :--- | :--- | :--- | :--- |
| **Backend application not starting** | Port conflict (8080) or DB unreachable | `docker compose logs backend` or check `target/` logs | Verify DB container running; check environment variables |
| **Database connection refused** | MySQL container offline or bad credentials | `docker compose ps db` | `docker compose up -d db`; verify `.env` credentials |
| **Flyway migration failure** | Checksum mismatch or lock table deadlock | Review startup log for `FlywayException` | Check `flyway_schema_history`; repair migration if non-prod |
| **User cannot log in (401 / locked)** | 5 failed attempts or incorrect credentials | Check audit log for login failure entries | Wait 15 min for lock expiry, or admin reset password |
| **Frontend cannot reach backend (CORS / 502)** | Nginx misrouting or backend crash | `curl -i http://localhost:8080/actuator/health` | Restart backend; verify `proxy_pass` in `nginx.conf` |
| **Docker container crashing in loop** | Out of memory (OOM) or missing env var | `docker inspect <container> | grep OOMKilled` | Increase JVM/Docker memory limits; verify `.env` |
| **SSL certificate expired / warning** | Certbot auto-renewal failed | `certbot certificates` | `certbot renew --dry-run` |
| **Database backup script fails** | Insufficient disk space or mysqldump lock | `df -h` on host | Free storage; verify backup target permissions |
| **Deployment lock active** | Previous deployment interrupted | Check for file `deployment/.deploy.lock` | Remove stale lock if no active deployment is running |

---

### 1. Application Startup Issues

#### Symptom: Spring Boot Fails with `PortInUseException: Port 8080 is already in use`
- **Diagnosis**: Another process (or orphaned Java daemon) is listening on port 8080.
- **Windows Resolution**:
  ```powershell
  Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | Select-Object OwningProcess
  Stop-Process -Id <PID> -Force
  ```
- **Linux/Docker Resolution**:
  ```bash
  sudo lsof -i :8080
  sudo kill -9 <PID>
  ```

#### Symptom: Spring Boot Fails with `CommunicationsException: Communications link failure`
- **Diagnosis**: Backend cannot reach MySQL database on port 3306.
- **Resolution**:
  1. Check MySQL container status:
     ```bash
     docker compose ps db
     ```
  2. Test TCP connectivity to MySQL:
     ```bash
     nc -zv localhost 3306
     ```
  3. Verify `.env` or `application-prod.yml` configuration:
     - Host: `db` (when inside Docker network) or `localhost` (when running locally)
     - Username: `rbg_user`
     - Database: `rbg_technologies`

---

### 2. Flyway Migration Failures

#### Symptom: `FlywayException: Migration checksum mismatch for migration VXX`
- **Root Cause**: A previously applied SQL migration file in `db/migration/` was modified after application.
- **Production Resolution**:
  > [!WARNING]
  > Never edit historical migration files in production. Any schema change must be created as a new incremental migration file (`V28__...sql`).
- If an emergency checksum update is required on a non-production environment:
  ```bash
  mvn flyway:repair
  ```

#### Symptom: `FlywayException: Waiting for changelog lock`
- **Root Cause**: A previous deployment was abruptly terminated mid-migration.
- **Resolution**:
  1. Log into MySQL:
     ```bash
     mysql -u rbg_user -p rbg_technologies
     ```
  2. Inspect migration table:
     ```sql
     SELECT * FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 5;
     ```
  3. If a row has `success = 0`, inspect the failed statement, resolve the underlying schema inconsistency, and re-execute.

---

### 3. Authentication & Access Issues

#### Symptom: User Receives "Account is temporarily locked"
- **Root Cause**: `LoginAttemptService` locked the account or IP address due to 5 consecutive failed login attempts.
- **Resolution**:
  - The lock automatically expires after 15 minutes.
  - To immediately unlock, an administrator can change the user's password or restart the backend instance (in-memory counter resets on restart).

#### Symptom: Authenticated User Receives HTTP 403 Forbidden
- **Root Cause**: The user's role lacks the required granular permission for the endpoint.
- **Diagnosis**: Inspect the user's roles and permissions in **Administration > Users** or run:
  ```sql
  SELECT r.role_name, p.permission_name 
  FROM users u
  JOIN user_roles ur ON u.id = ur.user_id
  JOIN roles r ON r.id = ur.role_id
  JOIN role_permissions rp ON rp.role_id = r.id
  JOIN permissions p ON p.id = rp.permission_id
  WHERE u.username = 'target_user';
  ```

---

### 4. Reverse Proxy & Nginx Triage

#### Symptom: Browser Displays `502 Bad Gateway`
- **Diagnosis**: Nginx is running, but the upstream Spring Boot backend is down.
- **Resolution**:
  1. Inspect backend container health:
     ```bash
     docker compose ps backend
     docker compose logs --tail=100 backend
     ```
  2. Check actuator endpoint directly:
     ```bash
     curl -i http://localhost:8080/actuator/health
     ```
  3. Restart backend container:
     ```bash
     docker compose restart backend
     ```

#### Symptom: Browser Displays Static 404 on Page Refresh (Client Routing)
- **Diagnosis**: Nginx is attempting to find a physical file matching the React route instead of falling back to `index.html`.
- **Resolution**: Verify that Nginx server block contains:
  ```nginx
  location / {
      root /usr/share/nginx/html;
      try_files $uri $uri/ /index.html;
  }
  ```

---

### 5. Automated Backup & Restore Triage

#### Symptom: `backup.sh` Fails with `Disk space threshold exceeded`
- **Diagnosis**: Host storage has less than 20% free space.
- **Resolution**:
  1. Check disk utilization: `df -h`
  2. Remove old dangling Docker images:
     ```bash
     docker image prune -a --filter "until=72h"
     ```
  3. Verify backup archive location `/backups` and prune expired monthly archives if necessary.

#### Verifying Backup Integrity On Demand
Execute the non-destructive backup verification script:
```bash
bash deployment/scripts/verify-backup.sh
```

---

### 6. Emergency Rollback Execution
If a production deployment introduces critical defects, invoke the automated non-interactive rollback immediately:
```bash
bash deployment/scripts/rollback.sh --auto
```
This restores the previous healthy Docker container images, executes Actuator health probes, runs automated smoke tests, and logs the action to `deployment/deployment-audit.log`.
