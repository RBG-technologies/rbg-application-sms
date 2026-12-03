# RBG Technologies / RBG Institute Student Management System
## Production Release Checklist

**Target Version**: `v1.1.0`  
**Application**: RBG Institute Student Management System  

Use this checklist for every production release to ensure data integrity, system security, and zero downtime regressions.

---

### Phase 1: Pre-Release Validation (PR & CI)
- [ ] **Feature Verification**: All business requirements verified against specifications.
- [ ] **Pull Request Approved**: Code reviewed by at least one authorized maintainer.
- [ ] **Frontend Quality Gate Passed**:
  - `npm ci` completed without dependency conflicts.
  - `npm run lint` reported 0 errors.
  - `npm run typecheck` (`tsc --noEmit`) passed with 0 errors.
  - `npm run build` succeeded with entry bundle < 100 kB.
- [ ] **Backend Quality Gate Passed**:
  - `mvn clean verify` passed with 127/127 tests passing.
  - All critical business logic tests pass:
    - Deterministic Student ID Generation (`RBG + Batch + 4-digit sequence`).
    - Attendance percentage calculation ($\frac{P}{P+A} \times 100$).
    - Eligibility evaluation engine.
    - Fee ledger & payment recording integrity.
    - Online exam evaluation & scoring.
    - RBAC & ownership authorization tests.
- [ ] **Security & Secret Audit**:
  - `scan-secrets.sh` executed: 0 secrets or private keys detected.
  - `npm audit` executed: 0 critical vulnerabilities.
- [ ] **Container Image Verification**:
  - Multi-stage Docker builds compiled successfully and tagged with immutable Git SHA.

---

### Phase 2: Staging Validation
- [ ] **Staging Deployment Executed**: Deployed to isolated staging environment on `develop` push.
- [ ] **Staging Database Isolated**: Verified staging does NOT point to production MySQL.
- [ ] **Staging Smoke Tests Passed**: All 8 critical smoke tests passed.
- [ ] **Playwright E2E Regression Suite Passed**: All E2E workflows completed without errors.

---

### Phase 3: Production Pre-Deployment Gate
- [ ] **Release Tag Selected**: Semantic version tag created (`v1.1.0`).
- [ ] **Rollback Version Identified**: Previous stable commit SHA and container image recorded.
- [ ] **Production Approval Granted**: Manual sign-off in GitHub Actions Environment (`production`).
- [ ] **Deployment Lock Verified**: Ensured no concurrent deployment is active (`.deploy.lock`).
- [ ] **Database Pre-Deployment Snapshot**: Full consistent backup generated and integrity verified (`verify-backup.sh`).

---

### Phase 4: Production Deployment Execution
- [ ] **Immutable Image Rollout**: Containers deployed with commit SHA image tag.
- [ ] **Flyway Migration Applied**: Database migrations validated and applied cleanly.
- [ ] **Spring Boot Health Probe**: `/actuator/health` reports status `UP`.
- [ ] **Frontend Nginx Probe**: Static assets and SPA respond with HTTP 200.
- [ ] **Automated Smoke Tests**: All 8 production smoke test probes pass.
- [ ] **Audit Trail Logged**: Deployment record committed to `deployment/deployment-audit.log`.

---

### Phase 5: Post-Release Monitoring & Sign-Off
- [ ] **System Metrics Verified**: CPU, RAM, and disk utilization within normal operating bounds.
- [ ] **Live Logs Inspected**: Zero uncaught exceptions or error bursts.
- [ ] **Monitoring Daemon Active**: Background monitoring (`monitor-system.sh`) active.
- [ ] **Release Notes Published**: `CHANGELOG.md` updated with release highlights.
- [ ] **Stakeholder Notification**: Confirmation sent to institute operations team.
