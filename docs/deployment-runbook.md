# RBG Technologies / RBG Institute Student Management System
## Production Deployment Runbook

**Document ID**: `RUNBOOK-DEP-001`  
**Current System Version**: `v1.1.0`  
**Target Infrastructure**: Ubuntu 22.04/24.04 LTS, Docker Compose, Nginx, Spring Boot 3.3, MySQL 8.0  

---

### 1. Pre-Deployment Verification

Before any production deployment is triggered, complete the following gates:

- [ ] **CI Quality Gate**: Verify that the latest commit on `main` has passed all CI stages:
  - Frontend: ESLint, TypeScript (`tsc --noEmit`), and production bundle build.
  - Backend: Maven compilation, Flyway schema validation, unit & integration test suite (127+ tests).
  - Security Scan: Zero secrets detected by `scan-secrets.sh`, zero critical npm vulnerabilities.
  - Docker Build: Frontend and backend multi-stage images successfully built.
- [ ] **Staging Verification**: Ensure the change was deployed to Staging (`develop`) and verified with staging smoke tests.
- [ ] **Release Tag & Change Scope**: Confirm target release version tag (e.g. `v1.1.0`) and review release notes in `CHANGELOG.md`.
- [ ] **Database Pre-Check**: Ensure no active manual schema alterations are in progress and MySQL has ample disk space (`df -h`).
- [ ] **Backup Verification**: Ensure pre-deployment backup is taken and verified.

---

### 2. Standard Production Deployment Procedure

#### Automated Deployment (GitHub Actions):
1. Navigate to **Actions** -> **CD - Automated Staging & Production Deployment**.
2. For merges into `main` or release tags (`v*.*.*`), GitHub Actions triggers the `deploy-production` job.
3. The designated release manager approves the deployment gate under **Review deployments** (`environment: production`).
4. The pipeline performs pre-deployment backup, applies immutable Docker image tags (`${{ github.sha }}`), executes Flyway migrations, verifies Actuator health, and executes smoke tests.

#### On-Server Automated Deployment (CLI):
If performing an authorized on-server deployment:
```bash
# 1. Connect to production server with non-root SSH user:
ssh deployer@sms.rbginstitute.com

# 2. Navigate to application root:
cd /home/deployer/app

# 3. Pull approved release tag or commit:
git fetch origin
git checkout v1.1.0

# 4. Execute the deployment pipeline script:
bash deployment/scripts/deploy.sh
```

The script automatically executes:
- **Lock Acquisition**: Acquires `deployment/.deploy.lock` to prevent concurrent deployments.
- **Pre-deployment Backup**: Generates an online consistent database dump via `backup.sh`.
- **Image Build & Tag**: Builds with immutable tag `${GIT_COMMIT}`.
- **Container Recreate**: Starts updated services (`docker compose up -d`).
- **Flyway Migration**: Spring Boot auto-validates and applies pending Flyway migrations.
- **Health Verification**: Polls `/actuator/health` until UP status is reported.
- **Automated Smoke Tests**: Runs 8 comprehensive security and endpoint tests via `smoke-test.sh`.
- **Audit Logging**: Logs deployment result to `deployment/deployment-audit.log`.

---

### 3. Post-Deployment Verification

Immediately following deployment completion:
1. **Actuator Health Check**:
   ```bash
   bash deployment/scripts/health-check.sh
   # Expected Output: HEALTH_STATUS: PASS
   ```
2. **Automated Smoke Tests**:
   ```bash
   bash deployment/scripts/smoke-test.sh
   # Expected Output: Smoke Test Summary: Passed: 8 | Failed: 0
   ```
3. **Live Container Log Inspection**:
   ```bash
   docker compose -f docker-compose.prod.yml logs --tail 30 backend
   ```
4. **Audit Trail Verification**:
   ```bash
   tail -n 3 deployment/deployment-audit.log
   ```

---

### 4. Emergency Failure & Abort Protocol

If any step in the deployment fails (e.g. backend fails to start within 90 seconds, Flyway migration fails, or smoke tests fail):

1. **Automated Rollback**:
   The deployment script `deploy.sh` automatically catches failures and triggers `rollback.sh --auto`.
2. **Manual Rollback**:
   If an issue is detected after deployment completion, execute immediate rollback:
   ```bash
   bash deployment/scripts/rollback.sh --auto
   ```
3. **Incident Escalation**:
   Notify engineering lead and reference the [Rollback Runbook](./rollback-runbook.md).
