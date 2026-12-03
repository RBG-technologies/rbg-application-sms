# Changelog

All notable changes to the **RBG Technologies / RBG Institute Student Management System** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v1.0.0] - 2026-09-11 (Production Release)

### Added
- **Core Architecture & Platform**:
  - Full-stack multi-user application built on React 18, Vite, TypeScript, Material-UI, Spring Boot 3.3 (Java 21), MySQL 8.0, and Nginx.
  - Multi-stage Docker containerization and Docker Compose production configuration.
  - Nginx reverse proxy with SSL termination, API routing, and asset caching.
- **Identity & Access Management (RBAC)**:
  - Secure stateless JWT authentication with encrypted access tokens and persistent refresh token rotation.
  - Granular Role-Based Access Control (RBAC) with 7 defined roles (`SUPER_ADMIN`, `ADMIN`, `TRAINER`, `COUNSELLOR`, `ACCOUNTS`, `PLACEMENT`, `VIEWER`) and 35+ permissions.
  - In-memory brute-force defense (`LoginAttemptService`) locking accounts/IPs after 5 consecutive failed attempts.
- **Student Lifecycle & Master Data**:
  - Student admission, profile management, qualification tracking, and college details.
  - Deterministic Student ID sequence generator (`RBG` + Batch Number + 4-digit sequence, e.g., `RBG760001`), transaction-safe and deadlock-free under high concurrency.
  - Student 360 view consolidating academic, financial, attendance, and exam histories in one holistic interface.
  - Student timeline tracking and audit history.
  - Document management with versioning, archive states, and magic-bytes file verification.
  - Bulk Excel student import with automatic formula injection sanitization and row preview.
- **Academic & Attendance Management**:
  - Course catalog and batch management with active/completed/cancelled lifecycle statuses.
  - Attendance tracking with daily, bulk, and monthly matrix views.
  - Standardized institute attendance formula: $\frac{\text{Present}}{\text{Present} + \text{Absent}} \times 100$ (excluding leaves and holidays).
  - Dedicated Job Guarantee (JG) program enrollment with separate attendance, curriculum, and placement tracking without duplicating student records.
- **Examinations & Online Assessment**:
  - Centralized question bank supporting multiple categories, difficulty levels, and code snippets.
  - Timed online examinations with question shuffling, auto-save attempt state, and auto-submission.
  - Strict answer key shielding: student question DTOs omit correct answers, scoring guides, and explanations.
  - Instant automated evaluation for multiple-choice questions (MCQ) and descriptive review capabilities.
  - Exam results publication and student performance analytics.
- **Finance, Fees & Payment Engine**:
  - Flexible course and program fee configuration with discount controls.
  - `BigDecimal` precision across all fee schedules, installments, balances, and partial/full payment entries.
  - Real-time receipt generation with sequential receipt numbers and print-ready receipts.
  - Overdue account tracking and aging debt reporting.
- **Certificate Eligibility Engine**:
  - Multi-factor deterministic eligibility calculation: Attendance ($\ge 75\%$), Exam Score ($\ge 70\%$), and Zero Outstanding Balance.
  - Separate criteria for standard course certificates versus Job Guarantee placement eligibility.
  - Audited supervisor override mechanism for exceptional approval with reason tracking.
- **Communication & Audit Trail**:
  - In-app notification center with unread counters, category filtering, and real-time alerts.
  - Institute-wide and batch-targeted announcement broadcasts.
  - Immutable, append-only audit logging (`audit_logs`) tracking actor, IP address, user-agent, entity mutations, and timestamps.
- **Production Scalability & Performance**:
  - Route-level code splitting with `React.lazy()` and `<Suspense>`, reducing initial bundle size by 96.8% (from 1,595 kB to 51 kB).
  - Composite database indexes across critical query paths (Flyway `V27`).
  - L1 in-memory caching for read-heavy system settings and course catalogs.
  - GZIP HTTP response compression and HikariCP connection pool tuning.
- **CI/CD & DevOps Automation**:
  - GitHub Actions CI pipeline (`.github/workflows/ci.yml`) validating frontend lint/typecheck/build, backend tests on isolated MySQL, secret scanning, and multi-stage container builds.
  - GitHub Actions CD pipeline (`.github/workflows/cd.yml`) supporting automated staging deploys and approval-gated production releases.
  - Deployment locking (`deployment/.deploy.lock`), non-interactive automated rollback (`rollback.sh --auto`), and rollback drill simulation.
- **Backup & Disaster Recovery**:
  - Daily automated MySQL dump generation with gzip compression and SHA256 checksums.
  - Tiered backup retention (7 daily, 4 weekly, 12 monthly).
  - Automated backup integrity verifier (`verify-backup.sh`) and non-destructive restore tester (`test-restore.sh`).
- **Comprehensive Documentation Suite**:
  - Full administrator, trainer, accounts, counsellor, and placement guides.
  - Concrete troubleshooting, incident response, and scheduled maintenance runbooks.
  - Master handover documentation.
