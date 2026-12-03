# RBG Technologies / RBG Institute Student Management System
## Official Master Project Handover Document (v1.0.0 Release)

**System Name**: `RBG Technologies / RBG Institute Student Management System`  
**Release Version**: `1.0.0` (Production Ready, Feature Frozen)  
**Handover Date**: `September 11, 2026`  
**Target Environment**: `Ubuntu 22.04 LTS / Docker Compose / Nginx / Spring Boot 3.3 / MySQL 8.0`

---

### 1. Executive Summary & Architecture Overview

The **RBG Technologies Student Management System** is a complete, production-hardened web application designed to run the operational, academic, financial, and compliance workflows of RBG Technologies and its affiliated training institutes.

#### System Topology
```
Internet
   │
   ▼
[Nginx 1.25 Reverse Proxy / TLS Termination]  (:80 / :443)
   ├── Static Single Page App Assets (React 18 + Vite)
   └── /api, /actuator Reverse Proxy
         │
         ▼
   [Spring Boot 3.3 Backend] (:8080)
         │  (HikariCP Pool, JPA/Hibernate, Flyway Migrations V1-V27)
         ▼
   [MySQL 8.0 Database Container] (:3306)
         ├── Persistent Named Volume (rbg_mysql_data)
         └── Automated Gzip Backups (/backups)
```

---

### 2. Comprehensive Module Inventory

| Module | Core Functionality | Primary Backend Controller / Service | Primary Frontend Page |
| :--- | :--- | :--- | :--- |
| **Authentication & RBAC** | Stateless JWT tokens, refresh rotation, brute-force lockout, 7 roles | `AuthController`, `LoginAttemptService` | `/login`, `UsersPage.tsx` |
| **Courses & Batches** | Academic catalog, batch life-cycles, trainer assignment | `CourseController`, `BatchController` | `/courses`, `/batches` |
| **Student Lifecycle** | Admissions, Student ID sequence (`RBG[Batch][Seq]`), Student 360 | `StudentController`, `BatchStudentSequenceRepository` | `/students`, `/students/:id` |
| **Attendance** | Daily, bulk, and monthly matrix ($\frac{P}{P+A} \times 100$), low-attendance alerts | `AttendanceController`, `AttendanceService` | `/attendance` |
| **Job Guarantee (JG)** | Separate JG enrollment, dedicated JG attendance, mock interviews | `JobGuaranteeController`, `StudentService` | `/job-guarantee` |
| **Question Bank & Exams** | Multi-topic question bank, timed attempts, answer shielding, auto-grading | `QuestionBankController`, `ExamController` | `/exams`, `/exams/:id` |
| **Fees & Payments** | Fee structures, installment plans, `BigDecimal` precision, PDF receipts | `FeeController`, `PaymentController`, `ReceiptService` | `/fees`, `/payments` |
| **Certificate Eligibility** | Multi-criteria engine ($\ge 75\%$ att, $\ge 70\%$ score, zero balance), audited override | `EligibilityController`, `EligibilityService` | `/eligibility` |
| **Reports & Excel Export** | Dynamic filters, formula-injection-safe `.xlsx` generation | `ReportController`, `ExcelExportService` | `/reports` |
| **Notification Center** | In-app notification bell, unread counters, institute announcements | `NotificationController`, `AnnouncementController` | Top Bar Bell, `/announcements` |
| **Compliance Documents** | Multi-version uploads, magic-bytes file inspection (`%PDF`, `\x89PNG`) | `DocumentController`, `DocumentService` | Student 360 Documents Tab |
| **Bulk Import** | Excel template download, formula sanitization, row validation preview | `StudentImportController`, `StudentImportService` | `/students/import` |
| **Audit Logs** | Immutable, append-only audit trail capturing actor, IP, mutations | `AuditLogController`, `AuditService` | `/audit-logs` |
| **System Settings** | Configurable institute parameters with L1 in-memory caching | `SystemSettingController`, `SystemSettingService` | `/settings` |

---

### 3. Production Environment & Configuration

All production configurations are driven strictly by environment variables without hardcoded credentials.

#### Primary Secrets & Environment Variables (`.env.production`)
- `SPRING_PROFILES_ACTIVE=prod`
- `DB_HOST=db`
- `DB_PORT=3306`
- `DB_NAME=rbg_technologies`
- `DB_USERNAME=rbg_user`
- `DB_PASSWORD=[SECURE_PASSWORD]`
- `JWT_SECRET=[256_BIT_CRYPTO_SECRET]`
- `JWT_EXPIRATION_MS=86400000`
- `BACKUP_RETENTION_DAYS=7`

---

### 4. Continuous Integration & Deployment (CI/CD)

The project includes pre-configured GitHub Actions pipelines:
1. **Continuous Integration (`.github/workflows/ci.yml`)**:
   - Runs on every PR to `main` and `develop`.
   - Executes ESLint, TypeScript check (`tsc --noEmit`), and production bundle build.
   - Executes backend compilation, Flyway schema validation, and complete test suite (136 tests) against an isolated MySQL service container.
   - Executes repository secret scan (`scan-secrets.sh`) and `npm audit`.
   - Builds multi-stage Docker images tagged with Git commit SHAs.
2. **Continuous Deployment (`.github/workflows/cd.yml`)**:
   - Deploys automatically to Staging on push to `develop`.
   - Production deployments on `main` require explicit manual environment approval.
   - Pre-deployment automated backup, container rolling update, Flyway migrations, and Actuator health check verification.
   - Automated rollback trigger (`rollback.sh --auto`) on health failure.

---

### 5. Backup & Disaster Recovery Architecture

- **RPO (Recovery Point Objective)**: $\le 24$ hours (daily automated backups at 02:00 UTC).
- **RTO (Recovery Time Objective)**: $\le 10$ minutes (automated restore script).
- **Backup Verification**: `deployment/scripts/verify-backup.sh` validates SHA256 checksums and file sizes.
- **Restore Testing**: `deployment/scripts/test-restore.sh` runs isolated database restorations.
- **Rollback Engine**: `deployment/scripts/rollback.sh --auto` provides non-interactive container and database recovery.

---

### 6. Support, Escalation & Maintenance Protocols

- **Tier 1 (Front Desk / Staff)**: User account creation, password resets, basic navigation guidance (refer to `docs/admin-guide.md` and `docs/role-guides.md`).
- **Tier 2 (System Administrator)**: Batch configuration, eligibility overrides, report generation, system setting updates.
- **Tier 3 (DevOps / Backend Lead)**: Container health, database migrations, CI/CD pipeline management, incident triage (refer to `docs/troubleshooting-guide.md` and `docs/incident-response-guide.md`).

---

### 7. Handover Acceptance Sign-Off

The **RBG Technologies Student Management System v1.0.0** is officially certified as **Production Ready**, thoroughly verified by automated regression tests, and handed over to the operational team.
