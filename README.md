# RBG Technologies / RBG Institute Student Management System (v1.0.0)

A multi-user, enterprise-grade student management web application engineered for educational institutes and professional training organizations. Built with React 18, Vite, TypeScript, Material-UI, Spring Boot 3.3 (Java 21), MySQL 8.0, and Nginx.

---

## 1. Project Structure

```
Application/
├── .github/workflows/                      # CI/CD Automation Workflows
│   ├── ci.yml                             # CI Quality Gate (Lint, Typecheck, Build, MySQL Tests, Docker Build)
│   └── cd.yml                             # CD Pipeline (Staging Auto-deploy & Approval-gated Production)
├── backend/                               # Spring Boot 3.3 Backend (Java 21)
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/rbg/institute/
│       │   │   ├── config/                # DataInitializer, CorsConfig, Caching
│       │   │   ├── controller/            # REST Controllers (Auth, Student, Fee, Exam, etc.)
│       │   │   ├── dto/                   # Request & Response Data Transfer Objects
│       │   │   ├── entity/                # JPA Relational Entities (3NF mapped)
│       │   │   ├── enums/                 # Domain Status & Type Enums
│       │   │   ├── exception/             # GlobalExceptionHandler & Error DTOs
│       │   │   ├── repository/            # Spring Data JPA Repositories with JOIN FETCH
│       │   │   ├── security/              # JWT, LoginAttemptService, SecurityConfig
│       │   │   ├── service/               # Core Business Services
│       │   │   └── RbgInstituteApplication.java
│       │   └── resources/
│       │       ├── application.yml        # Base configuration & GZIP compression
│       │       ├── application-dev.yml    # Development profile
│       │       ├── application-prod.yml   # Production profile (env-driven secrets)
│       │       ├── application-test.yml   # Isolated CI test profile
│       │       └── db/migration/          # Flyway schema migrations (V1 through V27)
│       └── test/                          # Unit, integration, performance & security tests (136 tests)
├── frontend/                              # React 18 + TypeScript + Material UI (Vite)
│   ├── package.json                       # Scripts: dev, build, lint, typecheck, test
│   ├── tsconfig.json
│   ├── vite.config.ts                     # Code-splitting & Rollup vendor chunking
│   ├── e2e/                               # Playwright end-to-end browser test suites
│   └── src/
│       ├── api/                           # Axios client with JWT refresh interceptors
│       ├── components/                    # UI Components (Student, Batch, Exam, etc.)
│       ├── context/                       # AuthContext & state providers
│       ├── layouts/                       # MainLayout with permission-based drawer navigation
│       ├── pages/                         # Lazy-loaded route pages with <Suspense>
│       └── types/                         # TypeScript domain interfaces
├── docs/                                  # Master Operational & User Documentation Suite
│   ├── admin-guide.md                     # Administrator & user operations guide
│   ├── role-guides.md                     # Staff role workflows (Trainer, Accounts, Counsellor, Placement)
│   ├── troubleshooting-guide.md           # Production diagnostic & recovery runbook
│   ├── incident-response-guide.md         # 10-step incident lifecycle & outage runbooks
│   ├── maintenance-plan.md                # Daily, weekly, monthly, quarterly maintenance schedules
│   ├── post-v1-enhancement-backlog.md     # Future non-blocking enhancement roadmap
│   ├── project-handover.md                # Official master handover document
│   ├── deployment-runbook.md              # Production deployment runbook
│   ├── rollback-runbook.md                # Rollback procedure & drill runbook
│   └── release-checklist.md               # Release management checklist
├── deployment/                            # Production Container & Shell Operations
│   ├── VERSION                            # Current release version (v1.0.0)
│   ├── nginx/                             # Nginx configuration & SSL rules
│   └── scripts/                           # deploy.sh, rollback.sh, backup.sh, restore.sh, scan-secrets.sh
├── docker-compose.yml                     # Development multi-container stack
└── docker-compose.prod.yml                # Production multi-container stack with Nginx
```

---

## 2. Quick Links to Operational Documentation
- [Administrator Operations Guide](docs/admin-guide.md)
- [Staff Role Guides (Trainer, Accounts, Counsellor, Placement)](docs/role-guides.md)
- [Troubleshooting & Diagnostics Guide](docs/troubleshooting-guide.md)
- [Incident Response Runbook](docs/incident-response-guide.md)
- [Long-Term Maintenance Plan](docs/maintenance-plan.md)
- [Post-v1.0 Enhancement Backlog](docs/post-v1-enhancement-backlog.md)
- [Master Project Handover](docs/project-handover.md)
- [Production Deployment Runbook](docs/deployment-runbook.md)
- [Production Rollback Runbook](docs/rollback-runbook.md)

---

## 3. Environment Variables

Configure environment variables in `.env` or system environment:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `DB_HOST` | `localhost` | MySQL host (`db` inside Docker network) |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `rbg_technologies` | Database name |
| `DB_USERNAME` | `root` | Database username |
| `DB_PASSWORD` | `root` | Database password |
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile (`dev`, `prod`, `test`) |
| `SERVER_PORT` | `8080` | Spring Boot backend port |
| `JWT_SECRET` | *(256-bit secret)* | HMAC-SHA256 signature secret for JWT tokens |
| `JWT_EXPIRATION_MINUTES` | `30` | Access token lifespan in minutes |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | `7` | Refresh token lifespan in days |
| `FRONTEND_URL` | `http://localhost:5173,http://localhost:3000` | Allowed CORS origins for frontend client |

---

## 4. Getting Started & Running Locally

### Database Setup
Ensure MySQL 8.0 is running on port `3306`:
```sql
CREATE DATABASE IF NOT EXISTS rbg_technologies CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Running Backend with Flyway Migrations:
```bash
cd backend
mvn clean test        # Applies Flyway migrations (V1 through V27) and executes 136 tests
mvn spring-boot:run   # Starts API server on http://localhost:8080
```

### Running Frontend:
```bash
cd frontend
npm install
npm run dev           # Starts Vite dev server on http://localhost:5173
```

---

## 5. Default Development Credentials

All seeded development staff accounts use password: **`Admin@123`**

| Username | Role | Purpose / Scope |
|:---|:---|:---|
| `admin` | `SUPER_ADMIN` | Full institute administrator (All permissions & User Management) |
| `john` | `TRAINER` | Trainer portal (Students, Batches, Attendance, Exams, Coding) |
| `priya` | `COUNSELLOR` | Counsellor portal (Student Admissions & Inquiries) |
| `rahul` | `ACCOUNTS` | Accounts portal (Fees & Payment Receipts) |

---

## 5. Security & Authentication Features (Phase 3)

- **JWT Access Tokens**: Stateless bearer tokens (30 min expiry) passed via `Authorization: Bearer <token>`.
- **Database Refresh Tokens**: Persisted, revocable refresh tokens in `refresh_tokens` table.
- **BCrypt Password Hashing**: Passwords stored exclusively as salted BCrypt hashes (`password_hash`).
- **Granular Permissions**: 25+ distinct authorities (`STUDENT_VIEW`, `ATTENDANCE_CREATE`, `USER_CREATE`, etc.) mapped via `ROLE_PERMISSIONS`.
- **Method-Level Security**: Protected with Spring Security `@PreAuthorize("hasAuthority('...')")`.
- **Audit Logging**: Sensitive security operations (`LOGIN_SUCCESS`, `LOGIN_FAILURE`, `PASSWORD_CHANGED`, `USER_DEACTIVATED`, etc.) recorded in `audit_logs` without credentials.
- **SuperAdmin Safeguard**: Protection against accidental lockout—deletion or deactivation of the last active super administrator is blocked.
- **Frontend Permission Guarding**: Dynamic sidebar navigation and page route authorization with seamless 401 token refresh and 403 access denial handling.

---

## 6. Course & Batch Management (Phase 4)

- **Course Management**: Full CRUD, case-insensitive duplicate prevention, duration and fee validations, active course toggles, and associated batch overview.
- **Batch Management**: Strictly positive numeric `batchNumber` (e.g. 76 for Phase 5 student ID generation `RBG760001`), course linkage, active course enforcement, date range constraints (`endDate >= startDate`), and status lifecycle (`PLANNED -> ACTIVE -> COMPLETED / CANCELLED`).
- **Granular Authorization**: `COURSE_VIEW`, `COURSE_CREATE`, `COURSE_UPDATE`, `BATCH_VIEW`, `BATCH_CREATE`, `BATCH_UPDATE`.
- **Integrated UI**: Responsive Material UI lists with server-side pagination, search, active course dropdowns, status transition modals, and deep links between courses and batches.

---

## 7. Student Management & RBG Student ID Generation (Phase 5)

- **Deterministic Sequential Student ID**: Pattern `RBG + batchNumber + 4-digit sequence` (e.g. `RBG760001`, `RBG760002`). Zero random numbers. Starts at `0001` per batch.
- **Concurrency & Pessimistic Locking**: Sequence tracked via `batch_student_sequences` with MySQL row-level lock (`PESSIMISTIC_WRITE`). Tested under multi-threaded concurrency.
- **Student Code Immutability**: The public ID is permanent once issued; profile updates and cohort reassignments never regenerate the code.
- **Student 360° Profile**: Multi-section registration flow, cascading course-to-batch dropdowns, copyable student ID badges, and a tabbed profile prepared for upcoming modules (Attendance, Exams, Coding, Fees, Placement).
- **Comprehensive API & Security**: `STUDENT_VIEW`, `STUDENT_CREATE`, `STUDENT_UPDATE` permissions, duplicate phone/email detection, and audit logging.

---

## 8. Attendance Management & Job Guarantee Cohorts (Phase 6)

- **Dual Program Attendance Architecture**:
  - **Main Course Attendance**: Filtered by Course and Batch, recording daily attendance for active batch students.
  - **Job Guarantee Attendance**: Multi-course cohort tracking. A student's main course and batch assignment remain untouched, and their permanent RBG student ID is preserved.
- **Job Guarantee Enrollment & Candidate Search**:
  - `[ + Add Student ]` modal allows searching active students across all courses by ID (`RBG...`), name, phone, course, or batch.
  - Prevents duplicate active enrollment (`409 Conflict`) while allowing historical attendance retention upon deactivation.
- **Calendar Automation & Day Types**:
  - **Sunday Detection**: Dynamic recognition of Sundays as non-class days without counting students absent. Supports `SUNDAY_OVERRIDE` when classes or workshops are scheduled.
  - **Holidays & No-Class**: Institute holidays and declared trainer-unavailable days prevent erroneous absent markings.
- **Authoritative Business Metrics**:
  $$\text{Attendance \%} = \frac{\text{PRESENT}}{\text{PRESENT} + \text{ABSENT}} \times 100$$
  (Approved `LEAVE` is excluded from the denominator; Sundays and Holidays are never counted as absent).
- **Interactive Daily & Monthly UI**:
  - Real-time statistics: Total Students, Present Today, Absent Today, Leave, Attendance %.
  - Quick action controls: *Mark All Present*, *Mark All Absent*, *Mark All Leave*, *Clear*.
  - Monthly attendance matrix grid with day-by-day status indicators (`P`, `A`, `L`, `S`, `H`, `NC`).
  - Active attendance history and metrics in the 360° Student Profile.
- **Transactional & Idempotent API**:
  - `/api/attendance/bulk` provides atomic batch upserts on unique composite `(student_id, attendance_date, program_type)`.
  - Reopening an already-marked date loads existing records for safe correction with audit trail logging.

---

## 9. Online Exams & Results Management (Phase 7)

- **Comprehensive Exam Lifecycle**:
  - Exam creation (`DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED`) with strict date windows, durations, passing percentage, and multi-batch linkages.
  - Question bank supporting Single Choice, Multiple Choice (checkboxes), and True/False with automatic scoring and point weights.
- **Secure Student Attempt Portal**:
  - Timed attempt execution with automatic submission when timer expires.
  - Anti-tamper validation ensuring one completed attempt per student per exam.
- **Aggregated Analytics & Granular Permissions**:
  - Attempt evaluations, score distributions, pass/fail percentages, and detailed question-level review for trainers.
  - Role-protected endpoints gated by `EXAM_VIEW`, `EXAM_CREATE`, `EXAM_UPDATE`, and `EXAM_ATTEMPT`.

---

## 10. Fees & Payment Processing (Phase 8)

- **Financial Integrity**:
  - Strict `BigDecimal` arithmetic with two decimal places (half-up rounding) for all amounts. Zero floating point rounding errors.
  - Standard Indian Rupee (`₹`) currency formatting across backend receipts and frontend tables.
- **Structured Fee Records**:
  - Total course fee, approved institute discounts, net payable, total paid, and overdue balances.
  - Automatic status transitions: `UNPAID` -> `PARTIALLY_PAID` -> `PAID` -> `OVERDUE`.
- **Payment Collection & Receipts**:
  - Multiple payment modes (Cash, UPI, Net Banking, Credit/Debit Card, Cheque, Bank Transfer).
  - Transaction reference tracking, receipt generation, and audit logging.
  - Protected by `FEE_VIEW`, `FEE_COLLECT`, and `FEE_DISCOUNT_APPROVE`.

---

## 11. Institute Dashboard & Analytics (Phase 9)

- **Holistic Executive Overview**:
  - Centralized command center aggregating institutional metrics across Students, Courses, Batches, Daily Attendance, Job Guarantee cohorts, Online Exams, and Financial Collections.
  - Server-side aggregation queries (`COUNT`, `SUM`, `AVG`, `GROUP BY`) executing directly on MySQL for high performance and zero data distortion.
- **Section-Level Authorization & Security**:
  - Root access guarded by `DASHBOARD_VIEW` permission (seeded across `SUPER_ADMIN`, `ADMIN`, `TRAINER`, `COUNSELLOR`, `ACCOUNTS`, `PLACEMENT`, `VIEWER`).
  - Section-level component shielding:
    - Attendance analytics gated by `ATTENDANCE_VIEW`.
    - Exam analytics gated by `EXAM_VIEW`.
    - Revenue, collections, and overdue fees gated by `FEE_VIEW`.
    - Student metrics gated by `STUDENT_VIEW`.
- **Authoritative Business Formulations**:
  - **Attendance %**:
    $$\text{Attendance \%} = \frac{\text{PRESENT}}{\text{PRESENT} + \text{ABSENT}} \times 100$$
    (Leaves excluded from the denominator; non-working Sundays and institute holidays excluded).
  - **Overdue Fees**:
    $$\text{Overdue Amount} = \sum (\text{Net Payable} - \text{Total Paid}) \quad \text{where } \text{Due Date} < \text{Current Date} \text{ and status} \neq \text{PAID}$$
  - **Exam Pass %**:
    $$\text{Pass \%} = \frac{\text{Total Passed Attempts}}{\text{Total Completed Attempts}} \times 100$$
- **Interactive Multi-Dimensional Filtering**:
  - Filter bar supporting Date Range presets (`Last 7 Days`, `Last 30 Days`, `This Month`, `This Quarter`, `Custom Range`).
  - Hierarchical Course selection dynamically scoping Batch selection dropdowns.
  - Filter triggers reactive updates across KPI cards, charts, and alert lists.
- **Rich Recharts Visualizations & Alert Lists**:
  - **Course Enrollment Bar Chart**: Student distribution across active courses.
  - **Monthly Attendance Trend Area Chart**: 6-month historical attendance rate trajectory.
  - **Exam Pass vs. Fail Stacked Bar Chart**: High-level cohort exam outcomes.
  - **Fee Collections vs. Overdue Composed Chart**: Monthly financial inflows compared against pending liabilities.
  - **At-Risk Student Tables**: Low attendance alerts (<75%), low exam performers (<passing mark), and overdue fee ledger with direct drill-down links.
  - **Recent Activity Audit Feed**: Real-time trail of administrative actions and events.
- **REST API Endpoints**:
  - `GET /api/dashboard/summary`: High-level counters, KPIs, and course enrollment breakdown.
  - `GET /api/dashboard/attendance`: Attendance rates, monthly trend points, and low-attendance students (<75%).
  - `GET /api/dashboard/exams`: Overall pass rate, average scores, per-exam performance stats, and at-risk examinees.
  - `GET /api/dashboard/fees`: Total billed, collections, overdue balances, monthly collection trends, and overdue fee list.
  - `GET /api/dashboard/recent-activity`: Top 20 chronological administrative events.

---

## 12. Reports & Excel Export Engine (Phase 10)

- **Dedicated Operational & Financial Reporting Hub (`/reports`)**:
  - Centralized, multi-category reporting engine for administrators, counsellors, trainers, and accounts personnel.
  - Interactive report selector organized into intuitive categories:
    1. **Students**:
       - *Student Master Report*: Comprehensive student directory with demographics, qualifications, stream, and status.
       - *Course-wise Student Report*: Filtered student roster grouped by course and active enrollment.
       - *Batch-wise Student Report*: Detailed cohort list by course and batch assignment.
       - *Job Guarantee Student Report*: Dedicated tracking for Job Guarantee program enrollees mapped to their primary course.
    2. **Attendance**:
       - *Daily Attendance Report*: Day-by-day attendance roll with statuses (`PRESENT`, `ABSENT`, `LEAVE`), remarks, and program type (`MAIN_COURSE`, `JOB_GUARANTEE`).
       - *Monthly Attendance Report*: Aggregated class days, presents, absents, leaves, and calculated attendance percentage.
       - *Low Attendance Report*: Early warning report highlighting students below attendance threshold (customizable: <75%, <70%, <60%, <50%).
       - *Job Guarantee Attendance Report*: Specific attendance tracking for Job Guarantee cohorts.
    3. **Exams**:
       - *Exam Result Report*: Individual examination outcome log with student scores, maximum marks, percentages, and results (`PASS`/`FAIL`).
       - *Student Exam Performance Report*: Aggregated student assessment metrics across all attempted tests (total exams, average %, passes, fails).
       - *Low Exam Performance Report*: Identifies examinees performing below passing benchmark (<70% or configured passing mark).
    4. **Fees & Payments**:
       - *Fee Summary Report*: Total course/JG fees, approved discounts, final payable, paid amounts, outstanding balances, and due dates.
       - *Payment Collection Report*: Financial ledger of payment transactions, receipt numbers (`RBG-PAY-XXXXXX`), payment modes (Cash, UPI, Bank Transfer, Card, Cheque), and verification status.
       - *Outstanding Fees Report*: Active accounts with pending balances and payment schedules.
       - *Overdue Fees Report*: Strictly identifies accounts past their due date with days overdue calculation.
    5. **Academic Summary**:
       - *Batch Summary Report*: Cohort timeline, enrollments, active counts, completions, dropouts, and JG enrollees.
       - *Course Summary Report*: High-level program health, total batches, active batches, and total enrolled students.
- **Backend Apache POI Excel Generation (`.xlsx`)**:
  - Server-side `.xlsx` workbook generation via Apache POI 5.3.0. Zero client-side Excel emulation.
  - Professional institutional formatting:
    - **Header Block**: "RBG Technologies", Report Title, Generation Timestamp, and explicit Applied Filters banner.
    - **Styled Header Row**: Dark theme `#1E293B`, bold white typography, center/left/right alignments matching data semantics.
    - **Formatted Data Cells**:
      - Indian Rupee Currency: `₹#,##0.00`
      - Percentages: `0.0%`
      - Dates: `dd-MM-yyyy`
      - Numeric Counters: `#,##0`
      - Status Badges: Upper-case text tags
    - **UX Enhancements**: Frozen top header pane (`createFreezePane(0, dataStartRow)`), alternating row fills, auto-fit column widths with protective maximum caps, and auto-filters.
  - **Complete Export Semantics**: Clicking "Export Excel" extracts all records matching current filter criteria, completely unconstrained by UI pagination limits.
- **Granular Security & Permission Control**:
  - `REPORT_VIEW`: Authorizes access to the `/reports` module and paginated reporting data.
  - `REPORT_EXPORT`: Authorizes Excel file generation and streaming downloads.
  - **Financial Layer Protection**: Financial reports (`FEE_SUMMARY`, `PAYMENT_COLLECTION`, `OUTSTANDING_FEES`, `OVERDUE_FEES`) strictly mandate `FEE_VIEW` / `PAYMENT_VIEW` in addition to report permissions. Unauthorized access yields `403 Forbidden`.
  - **Student Data Protection**: Student reports respect `STUDENT_VIEW`.
- **Reusable Frontend Filter Bar & Dynamic Table Component**:
  - Report selector with category grouping and permission-aware option pruning.
  - Contextual filters that dynamically adapt to the active report type (Search input, Course dropdown, Batch dropdown, Status, Program type, Date ranges with presets, Attendance threshold, Exam outcome, Payment method).
  - Material UI data grid featuring sorting, 25/50/100 pagination controls, loading skeletons, responsive horizontal scroll, and descriptive empty states.
  - Dynamic KPI summary banner at the top of each report displaying real-time aggregate statistics.
- **REST API Endpoints**:
  - `GET /api/reports/{reportType}`: Returns paginated report items, summary metrics, and applied filter tags.
  - `GET /api/reports/{reportType}/export`: Streams formatted `.xlsx` workbook with `Content-Disposition: attachment; filename="RBG_<ReportType>_<Date>.xlsx"`.
- **Testing Commands**:
  ```bash
  # Run dedicated Phase 10 backend integration test suite:
  mvn test -Dtest=ReportManagementTest
  
  # Run dedicated Phase 11 backend integration test suite:
  mvn test -Dtest=EligibilityEngineTest
  
  # Run full system regression test suite (89 tests across Phases 1-11):
  mvn test
  
  # Build and validate frontend TypeScript and asset compilation:
  cd frontend && npm run build
  ```

---

## 13. Eligibility Engine (Phase 11)

- **Real-Time, Explainable Decision Layer**:
  - Automatically determines whether an institute student qualifies for specific activities, certifications, or Job Guarantee placements.
  - Core philosophy: **"Is this student eligible, and if not, why?"** Every evaluation provides clear, prioritized, human-readable explanations.
  - **Dynamic & Non-Mutating**: Computes decisions in real time over live database records. No redundant snapshot tables, no fake values, and zero data mutation during evaluation.
- **Supported Evaluation Contexts**:
  - `GENERAL`: Evaluates standard course criteria: Student Status, Attendance, Exam Performance, and Tuition Fees.
  - `JOB_GUARANTEE`: Evaluates student's active enrollment in the Job Guarantee program in addition to Attendance, Exams, Fees, and Status. Does not modify the student's primary course or batch assignment.
- **Configurable Rules & Thresholds**:
  1. **Student Status Check**: Student must be `ACTIVE` or `COMPLETED`. Students marked `DROPPED` or `INACTIVE` are disqualified upfront.
  2. **Attendance Rule**:
     $$\text{Attendance \%} = \frac{\text{PRESENT}}{\text{PRESENT} + \text{ABSENT}} \times 100 \ge \text{threshold}$$
     - Uses live `attendance.minimum_percentage` system setting (default: `75.0%`).
     - Approved leaves, holidays, Sundays, and non-class dates are excluded from absences.
  3. **Exam Performance Rule**:
     - Aggregates evaluated online examination attempts (`AttemptStatus.EVALUATED`) for exams assigned to the student's course/batch.
     - Average percentage must meet or exceed `exam.minimum_percentage` system setting (default: `70.0%`).
     - Missing exam records are handled explicitly as `NOT_EVALUATED` and result in disqualification.
  4. **Fee & Payment Rule**:
     - Outstanding balance across applicable course fees and JG fees must be `₹0.00`.
     - Students with outstanding balance $> 0$ are disqualified with their exact pending Rupee amount. Voided, reversed, and cancelled payments are excluded.
  5. **Job Guarantee Rule**:
     - Required exclusively when evaluating under `JOB_GUARANTEE` context. Verifies active enrollment in `job_guarantee_enrollments` or student profile flag.
- **Hierarchical Priority of Failure Reasons**:
  1. Student Status (`"Student status is DROPPED; must be ACTIVE or COMPLETED."`)
  2. Attendance (`"Attendance is 60.0%, below the required 75.0%."`)
  3. Exam Performance (`"Exam score is 62.0%, below the required 70.0%."`)
  4. Fees & Payments (`"Outstanding fee balance is ₹15,000.00."`)
  5. Job Guarantee (`"Student is not enrolled in Job Guarantee."`)
  *All rules are evaluated simultaneously so the complete picture is transparently returned.*
- **System Settings Integration**:
  - Dynamically retrieves `attendance.minimum_percentage` and `exam.minimum_percentage` from `system_settings`. When administrative thresholds are changed, eligibility decisions instantly adapt without code modification.
- **Granular Security & Permission Control**:
  - `ELIGIBILITY_VIEW`: Grants permission to view student eligibility decisions, bulk evaluation lists, and dashboard cards.
  - `ELIGIBILITY_EXPORT`: Grants permission to stream and download `.xlsx` Excel eligibility reports.
  - Backend enforces strict Spring Security `@PreAuthorize` authorization (returns `401 Unauthorized` / `403 Forbidden`).
- **REST API Endpoints**:
  - `GET /api/eligibility/student/{studentId}?context=GENERAL`: Evaluates individual student qualification with full rule breakdown and reason list.
  - `GET /api/eligibility?courseId=..&batchId=..&context=..&overallStatus=..&search=..&page=0&size=25`: Multi-filter bulk evaluation with server pagination and aggregate summary counters.
  - `GET /api/eligibility/summary?courseId=..&batchId=..&context=..`: Aggregated counts of total evaluated, eligible students, and breakdown of specific failure types.
  - `GET /api/eligibility/export`: Generates and streams professional Apache POI Excel report (`RBG_Eligibility_Report_<Date>.xlsx`).
- **Full Institute Module Integration**:
  - **Eligibility Console (`/eligibility`)**: Dedicated console with active threshold badges, KPI summary cards, failure breakdown (Attendance, Exam, Fee, and JG failures), multi-parameter filter bar, responsive data table, and interactive detail inspection modal.
  - **Student 360 Page (`/students/:id`)**: Added an **Eligibility Tab** with real-time assessment, context switcher, rule cards, and quick navigation card in the Overview tab.
  - **Dashboard Integration (`/dashboard`)**: Displays live Eligibility KPI card widget for authorized staff (Eligible vs Not Eligible counts, Attendance failures, and Fee balance alerts).
  - **Reports Hub Integration (`/reports`)**: Added `ELIGIBILITY_REPORT` under the Eligibility category with Excel export capability.
- **Testing Commands**:
  ```bash
  # Run dedicated Phase 11 backend integration test suite (11 tests):
  mvn test -Dtest=EligibilityEngineTest

  # Run full system regression test suite (89 tests across Phases 1-11):
  mvn test

  # Run frontend build verification:
  cd frontend && npm run build

  # Run Playwright E2E test suite:
  cd frontend && npx playwright test e2e/eligibility.spec.ts
  ```

---

## 14. Audit Logs + System Settings (Phase 12)

- **Centralized Administrative Configuration (`/settings`)**:
  - Unifies configurable institute business rules, academic evaluation benchmarks, and application branding defaults.
  - **Category-Based Organization**:
    - **Institute**: Registered Name, Official Inquiries Email, Administrative Phone, Campus Address for Receipts, and Portal Website.
    - **Attendance**: Minimum Attendance Percentage threshold (`attendance.minimum_percentage`, default: `75%`, valid: `0` to `100`).
    - **Exams**: Minimum Exam Percentage threshold (`exam.minimum_percentage`, default: `70%`, valid: `0` to `100`), Coding Benchmark (`70%`), and Assignment Benchmark (`70%`).
    - **Application**: Application Display Title, Default Table Page Size (`25`, valid: `1` to `500`), and Locked Operational Currency (`INR ₹`).
  - **Real-Time Dynamic Impact**:
    - Setting modifications immediately affect the **Eligibility Engine**, **Reports**, and **Dashboard Analytics** on the very next query without requiring server restart or deployment.
  - **Confirmation Dialog for Critical Benchmarks**:
    - Changes to crucial thresholds (`attendance.minimum_percentage`, `exam.minimum_percentage`) display a mandatory confirmation modal summarizing Current vs New values and alerting the administrator to downstream eligibility consequences.
  - **Backend Validation & Security Whitelist**:
    - Server strictly validates data types, percentage ranges ($0 \le x \le 100$), email formats, and string lengths.
    - Setting keys are checked against an internal whitelist—arbitrary keys and dangerous system configurations (database passwords, JWT secrets, ports) cannot be added or modified via API.

- **Immutable Audit Trail System (`/audit-logs`)**:
  - Reliable, tamper-proof tracking answering: **WHO changed WHAT, WHEN, WHICH record was modified, BEFORE & AFTER values, and RESULT status (`SUCCESS`/`FAILURE`)**.
  - **Strict Immutability**:
    - No API update (`PUT`/`PATCH`) or deletion (`DELETE`) endpoints exist.
    - UI is strictly read-only with no edit or delete controls.
    - Audit logs cannot be modified once committed.
  - **Zero Sensitive Data Logging**:
    - Absolutely never logs passwords, password hashes, JWT tokens, card numbers, or database credentials.
    - Financial operations record receipt numbers (`RBG-PAY-XXXXXX`), amounts, and status without exposing payment credentials.
  - **Authenticated Security Context**:
    - User ID is derived exclusively from Spring Security's authenticated token context—cannot be spoofed from client requests.
    - Client IP address and User-Agent are automatically extracted from HTTP headers.
  - **Before / After State Comparison**:
    - For updates and setting modifications, structured JSON states are captured and cleanly displayed in the interactive inspection dialog.
  - **Comprehensive Multi-Parameter Querying**:
    - Supports full server-side pagination (default: 25, options: 25, 50, 100), column sorting (`createdAt`, `action`), and dynamic filters:
      - Keyword search across Entity ID, Student Code, Receipt Number, Action, and Description.
      - Action filter (populated from distinct server actions).
      - Module/Entity filter (`Student`, `Payment`, `StudentFee`, `OnlineExam`, `SystemSetting`, `User`, etc.).
      - Status filter (`SUCCESS` / `FAILURE`).
      - Date range boundaries (`fromDate` to `toDate`).

- **Tracked Application Events**:
  - **Authentication & Users**: `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `USER_CREATED`, `USER_UPDATED`, `USER_DELETED_SOFT`, `PASSWORD_RESET`, `ROLE_PERMISSIONS_UPDATED`
  - **Courses & Batches**: `COURSE_CREATED`, `COURSE_UPDATED`, `COURSE_ACTIVATED`, `BATCH_CREATED`, `BATCH_UPDATED`, `BATCH_STATUS_CHANGED`
  - **Students**: `STUDENT_CREATED`, `STUDENT_UPDATED`, `STUDENT_STATUS_CHANGED` (preserves student code `RBGXXXXXX`)
  - **Attendance**: `ATTENDANCE_MARKED`, `ATTENDANCE_UPDATED`, `BULK_ATTENDANCE_SAVED`
  - **Exams**: `EXAM_CREATED`, `EXAM_UPDATED`, `EXAM_QUESTIONS_UPDATED`, `EXAM_PUBLISHED`, `EXAM_CLOSED`, `EXAM_CANCELLED`, `QUESTION_CREATED`, `QUESTION_UPDATED`, `QUESTION_DEACTIVATED`, `RESULT_PUBLISHED`
  - **Fees & Payments**: `FEE_CREATED`, `FEE_UPDATED`, `FEE_CANCELLED`, `BATCH_FEE_ASSIGNED`, `PAYMENT_CREATED` (preserves receipt `RBG-PAY-XXXXXX`), `PAYMENT_VOIDED`
  - **Job Guarantee**: `JOB_GUARANTEE_ENROLLMENT_CREATED`, `JOB_GUARANTEE_ENROLLMENT_UPDATED`, `JOB_GUARANTEE_ENROLLMENT_REMOVED`
  - **System Settings**: `SYSTEM_SETTING_UPDATED` (recording setting key, old value, and new value)

- **Role & Permission Access**:
  - `SYSTEM_SETTINGS`: Granted to `SUPER_ADMIN` and `ADMIN` for modifying institute parameters and thresholds.
  - `AUDIT_LOG_VIEW`: Granted to `SUPER_ADMIN` and `ADMIN` for inspecting audit histories and inspecting Before/After states.
  - Unauthorized roles (`TRAINER`, `COUNSELLOR`, `ACCOUNTS`, `STUDENT`) are denied access at both backend API (`403 Forbidden`) and frontend route guards.

- **REST API Endpoints**:
  - `GET /api/settings`: Fetch all system settings.
  - `GET /api/settings/grouped`: Fetch settings grouped by category (`Institute`, `Attendance`, `Exams`, `Application`).
  - `GET /api/settings/{key}`: Fetch single setting by key.
  - `PUT /api/settings/{key}`: Update single setting with validation and audit logging.
  - `PUT /api/settings`: Batch update multiple settings with validation and audit logging.
  - `GET /api/audit-logs?search=..&action=..&entityName=..&status=..&fromDate=..&toDate=..&page=0&size=25&sortBy=createdAt&sortDir=desc`: Paginated search and filtering of immutable audit trail.
  - `GET /api/audit-logs/{id}`: Detailed inspection of a single audit event including Before/After JSON states.
  - `GET /api/audit-logs/actions`: List of distinct actions present in audit records.
  - `GET /api/audit-logs/entities`: List of distinct entity types present in audit records.

- **Testing Commands**:
  ```bash
  # Run dedicated Phase 12 backend integration test suite (12 tests):
  mvn test -Dtest=SystemSettingsAndAuditTest

  # Run full system regression test suite (101 tests across all Phases 1-12):
  mvn test

  # Run frontend build verification:
  cd frontend && npm run build

  # Run Playwright E2E test suite for Phase 12:
  cd frontend && npx playwright test e2e/settings_audit.spec.ts
  ```

---

## 15. Docker & Staging Environment (Phase 14)

### Architecture

```text
                                  Browser / Client
                                         │
                                         ▼ (Port 80)
               ┌──────────────────────────────────────────────────┐
               │              Frontend Container                  │
               │  ┌────────────┐               ┌────────────────┐ │
               │  │ Nginx 1.25 │ ─── /api/* ──▶│ Reverse Proxy  │ │
               │  └─────┬──────┘               └────────┬───────┘ │
               │        │ (SPA static /)                │         │
               │        ▼                               │         │
               │  React 18 Production Bundle            │         │
               └────────────────────────────────────────┼─────────┘
                                                        │
                                                        ▼ (Port 8080 internal)
               ┌──────────────────────────────────────────────────┐
               │               Backend Container                  │
               │  ┌─────────────────────────────────────────────┐ │
               │  │ Spring Boot 3.3 (Java 21 JRE Alpine)        │ │
               │  │ Actuator Healthcheck: /actuator/health      │ │
               │  │ Flyway V1–V23 Migrations                    │ │
               │  └──────────────────────┬──────────────────────┘ │
               └─────────────────────────┼────────────────────────┘
                                         │
                                         ▼ (Port 3306 internal)
               ┌──────────────────────────────────────────────────┐
               │                MySQL Container                   │
               │  ┌─────────────────────────────────────────────┐ │
               │  │ MySQL 8.0 Server                            │ │
               │  │ Healthcheck: mysqladmin ping                │ │
               │  └──────────────────────┬──────────────────────┘ │
               └─────────────────────────┼────────────────────────┘
                                         │
                                         ▼
                     Persistent Volume: rbg_mysql_data
```

### Key Highlights
- **Multi-Stage Docker Builds**:
  - **Backend**: `maven:3.9-eclipse-temurin-21-alpine` build stage packages executable fat JAR; `eclipse-temurin:21-jre-alpine` runtime runs as unprivileged user `appuser`.
  - **Frontend**: `node:20-alpine` build stage runs `npm ci` and `npm run build`; `nginx:1.25-alpine` runtime serves compiled static assets and proxies API requests.
- **Nginx Reverse Proxy & SPA Routing**:
  - Port `80` serves React single page application with `try_files $uri $uri/ /index.html` fallback for deep URLs (`/dashboard`, `/students/123`, `/reports`, `/eligibility`).
  - `/api/*` requests are transparently proxied to `http://backend:8080/api/` with streaming and WebSocket headers, eliminating client CORS complexity.
  - Static assets (`.js`, `.css`, `.png`, `.svg`) are cached with `Cache-Control: public, max-age=31536000, immutable`.
  - Hardened with security headers: `X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`, `Referrer-Policy`.
- **Database Persistence**:
  - MySQL uses named Docker volume `rbg_mysql_data` mapped to `/var/lib/mysql`.
  - Standard `docker compose down` halts the containers while preserving all institute database data intact.
- **Startup Ordering & Health Checks**:
  - MySQL container uses `mysqladmin ping`.
  - Spring Boot backend container uses `curl -f http://localhost:8080/actuator/health` and starts only after MySQL is healthy (`condition: service_healthy`).
  - Frontend container starts after backend is healthy.
- **Security & Port Isolation**:
  - Port `3306` (MySQL) and `8080` (Backend API) are **not** exposed to the public internet or host in staging.
  - All inter-service communication operates exclusively across Docker's private bridge network (`rbg_network`).
  - Passwords and secrets are configured via `.env` (git-ignored), with sanitized template provided in `.env.example`.

### Prerequisites
- Docker Engine 24.0+
- Docker Compose v2.20+

### Setup & Run Instructions

1. **Clone the Repository and Navigate to Workspace**:
   ```bash
   git clone <repository-url>
   cd RBG/Application
   ```

2. **Configure Environment File**:
   ```bash
   cp .env.example .env
   ```
   *Edit `.env` and configure passwords and JWT secret as required.*

3. **Build and Launch the Stack**:
   ```bash
   docker compose up -d --build
   ```

4. **Verify Service Health & Status**:
   ```bash
   docker compose ps
   ```
   *Expected Output:*
   ```text
   NAME           IMAGE                 COMMAND                  SERVICE      STATUS                    PORTS
   rbg_mysql      mysql:8.0             "docker-entrypoint.s…"   mysql        Up (healthy)              3306/tcp
   rbg_backend    application-backend   "sh -c 'java $JAVA_O…"   backend      Up (healthy)              8080/tcp
   rbg_frontend   application-frontend  "nginx -g 'daemon of…"   frontend     Up (healthy)              0.0.0.0:80->80/tcp
   ```

5. **Inspect Live Logs**:
   ```bash
   # All services
   docker compose logs -f

   # Specific services
   docker compose logs -f backend
   docker compose logs -f frontend
   docker compose logs -f mysql
   ```

6. **Access Application**:
   - Open browser: `http://localhost/` (or configured `FRONTEND_PORT`)
   - Default Super Admin credentials: `admin` / `Admin@123`

### Stopping & Managing Persistence

- **Stop containers safely (Data Preserved)**:
  ```bash
  docker compose down
  ```
  *Database tables, students, fees, attendance, and exam attempts remain intact in volume `rbg_mysql_data`.*

- **Restart containers**:
  ```bash
  docker compose restart
  ```

- **Rebuild after code modifications**:
  ```bash
  docker compose up -d --build
  ```

- **Teardown and Purge Database Volume (Intentional Clean Reset)**:
  ```bash
  docker compose down --volumes
  ```
  > [!WARNING]
  > This deletes the `rbg_mysql_data` volume and erases all persistent institute records.

### Troubleshooting Guide

| Issue | Cause | Solution |
| :--- | :--- | :--- |
| **Backend fails with `CommunicationsException: Communications link failure`** | MySQL container is still initializing schema on first launch. | Docker Compose `service_healthy` condition prevents this automatically. If manual, verify `docker compose logs mysql` shows `ready for connections`. |
| **Flyway Migration Failure on Startup** | Existing volume has conflicting or dirty migration checksums. | Run `docker compose down -v` to reset volume on staging, or inspect `flyway_schema_history` table. |
| **Frontend displays 502 Bad Gateway on `/api/*`** | Backend container is starting up or crashed. | Check `docker compose logs backend` to ensure Spring Boot completed startup and `/actuator/health` returns `UP`. |
| **Direct URL refresh returns 404** | Nginx missing SPA fallback directive. | Verify `frontend/nginx.conf` contains `try_files $uri $uri/ /index.html;`. |
| **Uploads lost on container recreate** | Upload directory not bound to persistent volume. | Verify named volume `rbg_uploads` is attached to `/app/uploads` in `docker-compose.yml`. |
| **Port 80 already in use on host** | Local IIS, Apache, or Skype occupying port 80. | Set `FRONTEND_PORT=8080` or `FRONTEND_PORT=3000` in `.env` and access via `http://localhost:3000`. |

---

## 15. Phase 15 — Production Deployment & Go-Live

The application includes an automated, production-hardened deployment architecture for Ubuntu LTS servers:

```text
                    INTERNET
                       │
                       ▼
                 DOMAIN + HTTPS (Port 443 / TLS 1.2 & 1.3)
                       │
                       ▼
            NGINX (Reverse Proxy & SPA Web Server)
                       │
              ┌────────┴────────┐
              ▼                 ▼
         React Frontend     Spring Boot 3.3 (Port 8080 - Internal)
                                │
                                ▼
                              MySQL 8.0 (Port 3306 - Internal)
```

### Production Security Boundaries
- **Publicly Accessible**: Port 22 (SSH), Port 80 (HTTP redirect), Port 443 (HTTPS).
- **Strictly Shielded**: Port 3306 (MySQL) and Port 8080 (Spring Boot) are attached exclusively to `rbg_prod_network` and are unreachable from the public internet.
- **Zero-Secret Policy**: No production passwords or JWT secrets are stored in Git; environment secrets are configured in `.env.production` (chmod 600) on the server.
- **Persistent Storage**: Dedicated Docker volumes `rbg_prod_mysql_data` and `rbg_prod_uploads`.
- **Log Rotation**: Capped at 20MB per file with 5 max files to safeguard server disk capacity.

### Quick Production Deployment Workflow

1. **Server Hardening & Firewall Setup (Ubuntu LTS)**:
   ```bash
   sudo bash deployment/scripts/setup-server.sh
   ```

2. **Configure Production Environment**:
   ```bash
   cp .env.production.example .env.production
   chmod 600 .env.production
   # Generate secrets: openssl rand -hex 32
   nano .env.production
   ```

3. **Initialize Let's Encrypt SSL/TLS Certificate**:
   ```bash
   bash deployment/scripts/init-ssl.sh
   ```

4. **Deploy Production Stack**:
   ```bash
   bash deployment/scripts/deploy.sh
   ```

5. **Execute Automated Smoke Tests**:
   ```bash
   bash deployment/scripts/smoke-test.sh
   ```

### Production Maintenance Scripts
- **Database Backup (Gzip compressed, 30-day retention)**: `bash deployment/scripts/backup.sh`
- **Application Rollback**: `bash deployment/scripts/rollback.sh`
- **Container Status**: `docker compose -f docker-compose.prod.yml ps`
- **Operations Runbook**: Detailed procedures in [deployment/OPERATIONS.md](deployment/OPERATIONS.md).

---

## 16. Phase 16 — Backup, Monitoring & Disaster Recovery

The system incorporates an automated disaster recovery and health monitoring architecture designed for educational institutions:

### Key Capabilities & Recovery Targets
- **Recovery Point Objective (RPO)**: 24 Hours (daily automated backup at 02:00 AM UTC).
- **Recovery Time Objective (RTO)**: < 15 minutes (container restoration) / < 2 hours (cold-server recovery).
- **Tiered Retention Policy**:
  - Daily backups: Retained for **14 days**.
  - Weekly snapshots (Sunday): Retained for **4 weeks**.
  - Monthly snapshots (1st of month): Retained for **3 months**.
- **Deep Backup Verification**: Validates gzip headers and confirms table structures for all 12 core business entities (`users`, `students`, `courses`, `batches`, `attendance`, `student_fees`, `payments`, `exams`, `audit_logs`, `system_settings`).
- **Isolated Non-Destructive Restore Drill**: Tests backup integrity in a temporary database without modifying live production data.
- **Resource & Health Monitoring**: Continuous monitoring for container health, disk space (70%/80%/90% thresholds), RAM, and backup recency (>26h warning).
- **Multi-Channel Alert Dispatcher**: Supports Webhooks (Slack/Discord/Teams), Email, and local audit logging with 60-minute alert cooldown deduplication.

### Core Disaster Recovery Commands
- **Unified Multi-Tier Backup & Offsite Sync**:
  ```bash
  bash deployment/scripts/backup-all.sh
  ```
- **Deep Backup Verification**:
  ```bash
  bash deployment/scripts/verify-backup.sh backups/<backup_file>.sql.gz
  ```
- **Isolated Restore Drill (Safe / Non-Destructive)**:
  ```bash
  bash deployment/scripts/test-restore.sh
  ```
- **Bare-Metal Disaster Recovery Orchestrator**:
  ```bash
  bash deployment/scripts/disaster-recovery.sh
  ```
- **System Health & Monitoring Probe**:
  ```bash
  bash deployment/scripts/health-check.sh
  bash deployment/scripts/monitor-system.sh
  ```

### Detailed Operations Documentation
- [Backup Guide](documentation/operations/backup.md)
- [Restore Runbook](documentation/operations/restore.md)
- [Monitoring Manual](documentation/operations/monitoring.md)
- [Disaster Recovery Plan](documentation/operations/disaster-recovery.md)
- [Incident Response Playbooks](documentation/operations/incident-response.md)

---

## 17. Phase 17 — User Acceptance Testing (UAT)

Phase 17 validated real-world institute operational readiness across all 7 operational roles (`SUPER_ADMIN`, `ADMIN`, `TRAINER`, `COUNSELLOR`, `ACCOUNTS`, `PLACEMENT`, `VIEWER`), certifying that technical correctness, business workflow correctness, user experience, and institute process compatibility are fully aligned.

### UAT Operational Validation Summary
- **Total UAT Scenarios Tested**: 42 business scenarios across 6 integration suites and E2E role specifications.
- **Workflow Acceptance Scorecard**: 19 / 19 Core Functional Areas Verified (**100% PASS**).
- **Role Acceptance Matrix**: 7 / 7 Roles Fully Accepted (**100% ACCEPTED**).
- **Production Data Protection**: Strict isolation of UAT records (`UAT Student 001`, `UAT Batch 76`, etc.) with zero modification of live business data.
- **Core Life Cycles Validated**:
  - Full Student Academic Lifecycle (Admissions $\to$ Batching $\to$ Attendance $\to$ Examination $\to$ Eligibility $\to$ Placement).
  - Institute Financial Accounting (Full payments, Partial installments, Scholarship discounts, Receipts, Overdue ledgers).
  - Online Exam Authoring & Automated Evaluation (MCQ, True/False, Short Answer, Descriptive grading).
  - Business Reporting & Verified Excel `.xlsx` Exports.
  - Multi-Criteria Eligibility Engine (Attendance $\ge$ 80%, Exams $\ge$ 70%, Due = 0).

### Key UAT Deliverables & Artifacts
- **Automated UAT Backend Suite**: `backend/src/test/java/com/rbg/institute/UserAcceptanceTestingWorkflowTest.java` (All 6 tests passing).
- **Frontend E2E UAT Specification**: `frontend/e2e/uat_workflows.spec.ts`.
- **Master UAT Test Plan**: [documentation/uat/uat-test-plan.md](documentation/uat/uat-test-plan.md)
- **Controlled Scenarios & Data Matrix**: [documentation/uat/uat-scenarios-and-data.md](documentation/uat/uat-scenarios-and-data.md)
- **Issues, Usability & Feedback Register**: [documentation/uat/uat-issues-and-feedback.md](documentation/uat/uat-issues-and-feedback.md)
- **Executive UAT Sign-Off Certificate**: [documentation/uat/uat-sign-off.md](documentation/uat/uat-sign-off.md)

---

## 18. Phase 18 — Institute Workflow Optimization

Phase 18 streamlined daily operational workflows based on real-world UAT feedback, making the system faster, clearer, and safer for institute staff without altering core business rules or compromising security.

### Key Workflow Enhancements
- **Global Student Quick Search**: Embedded debounced search bar in top navigation bar; allows instant lookup by Student ID, Name, or Phone, navigating directly to Student 360 in 1 click.
- **Search Performance**: 300ms debounce buffer applied across search inputs, eliminating redundant backend API queries by ~90%.
- **Instant Student 360 Summary**: Top-level executive KPI strip displaying Attendance %, Exam Average %, Fee Balance Due, and Placement Eligibility status instantly upon profile load.
- **Payment Entry Safety Previews**: Real-time calculated preview box in the payment recording modal (`Outstanding Before` $\to$ `Payment Amount` $\to$ `Outstanding After`) with overpayment protection and duplicate-submission prevention.
- **Attendance Bulk Operations & Clarity**: 1-click "Mark All Present" button with explicit text status badges (`PRESENT`, `ABSENT`, `LEAVE`) and filter retention post-save.
- **Database Index Optimization (`V24`)**: High-performance composite indexes deployed for student rosters, payment dates, fee status, and exam batch lookups.
- **Actionable Error Feedback**: Implemented user-friendly database constraint exception handling in `GlobalExceptionHandler`.
- **Documentation**: Detailed guide and measurement metrics in [documentation/operations/workflow-optimization.md](documentation/operations/workflow-optimization.md).

---

## 19. Phase 19 — Notifications & Communication

Phase 19 introduced a simple, reliable institute communication and in-app notification system that alerts staff to critical follow-ups and keeps students informed without external brokers or complex messaging services.

### Core Communication Features
- **In-App Notification Center**: Top navigation bell with live pulsing unread badge count, dropdown preview popover, and dedicated `/notifications` management center with `All` and `Unread Only` filtering.
- **Fee Reminders Follow-up**: Dedicated `/fee-reminders` accounts screen displaying students with outstanding balances, overdue day counts, and 1-click reminder dispatch with custom message dialog.
- **Low Attendance Warnings**: Automated detection of students below the institute threshold (`attendance.minimum_percentage` = 75%) with 1-click warning alerts delivered directly to the student portal.
- **Exam & Result Alerts**: Auto-dispatches notification alerts when assessments are published for a batch and when final results are published for student attempts.
- **Institute Broadcast Announcements**: Dedicated `/announcements` management suite allowing staff to draft, schedule, publish, and deactivate notices targeted to `ALL`, `COURSE`, `BATCH`, or `ROLE`.
- **Dashboard Notification Integration**: Compact notification widget embedded on the main dashboard showing live unread count and latest alerts with quick navigation.
- **Fail-Safe & Idempotency Design**: Notifications are non-blocking and fail-safe—notification dispatch errors never roll back underlying business transactions (such as fee payments). Idempotency keys prevent alert spamming.
- **Security & Recipient Isolation**: Strict user-level data isolation enforced via Spring Security; users cannot view or mark read notifications belonging to others.
- **Flyway Migration (`V25`)**: Database tables `notifications` and `announcements` created with composite indexes and granular permissions (`NOTIFICATION_VIEW`, `NOTIFICATION_MANAGE`, `ANNOUNCEMENT_CREATE`, `ANNOUNCEMENT_VIEW`).
- **Comprehensive Testing**: 100% test pass across backend suite (`NotificationAndCommunicationTest.java`) and Playwright E2E suite (`notifications_communication.spec.ts`).
- **Documentation**: Detailed guide in [documentation/operations/notifications.md](documentation/operations/notifications.md).

---

## 20. Phase 20 — Advanced Student & Management Features

Phase 20 implemented high-value advanced student management features:
- **Student Document Management & Verification**: Upload, preview, and review student ID proofs, degrees, and certificates with profile completeness indicator (0-100%).
- **Student Follow-ups & Counseling Console**: Track prospective student inquiries, trial classes, fee payment discussions, and disciplinary notes.
- **Batch 360 Operational Console**: Unified operational command center displaying real-time attendance rate, fee collection progress, exam status, and student rosters per batch.
- **Bulk Student Excel Import**: Multi-row student onboarding with validation previews and duplicate detection.
- **Certificate Issuance & Completion**: Multi-criteria certificate generation and status tracking.
- **Management & Operational Analytics**: Dashboard metrics, batch revenue charts, and operational KPIs.

---

## 21. Phase 21 — Production Optimization & Scalability

Phase 21 established production-grade performance, scalability, and resource optimization without adding external infrastructure complexity:
- **Frontend Code Splitting**: 36+ routes split via `React.lazy()` and `<Suspense>`, reducing initial JS bundle by **96.8%** (from 1,595 kB to 51 kB).
- **Vendor Chunk Partitioning**: Discrete long-term cached vendor chunks (`react`, `mui`, `charts`, `form`, `utils`).
- **L1 In-Memory Spring Cache**: Microsecond caching for `system_settings` and `courses` with clean eviction triggers.
- **Elimination of N+1 Queries**: Deployed `JOIN FETCH` queries across students, batches, and payments.
- **Flyway Composite Indexes (`V27`)**: 6 composite indexes accelerating hot query paths.
- **Deadlock-Free Student ID Generation**: Synchronized sequence lock eliminating MySQL InnoDB gap lock deadlocks under high concurrency.
- **Detailed Documentation**: [documentation/operations/production-performance.md](documentation/operations/production-performance.md).

---

## 22. Phase 22 — CI/CD & Automated Deployment

Phase 22 established an automated, reliable, and auditable CI/CD pipeline using **GitHub Actions**, strict branch protection, isolated testing environments, pre-deployment backups, health checks, and automated rollback capabilities.

### Branching Strategy
```text
main           -> Protected Production branch (Requires PR, CI pass, manual approval)
develop        -> Integration / Staging branch (Requires PR, CI pass)
feature/*      -> Development branches
hotfix/*       -> Production emergency fixes
```

### Continuous Integration (CI) Pipeline (`.github/workflows/ci.yml`)
1. **Frontend CI**: `npm ci`, ESLint, TypeScript check (`npm run typecheck`), and production build (`npm run build`).
2. **Backend CI**: Java 21, isolated MySQL 8.0 service container, Flyway schema migration validation, and full test suite (`mvn clean verify -Dspring.profiles.active=test`).
3. **Security Scan**: Native secret scanner (`deployment/scripts/scan-secrets.sh`) checking for private keys and leaked tokens, plus npm critical vulnerability audit.
4. **Docker Image Build**: Multi-stage build of backend and frontend images tagged with immutable Git commit SHA.

### Continuous Deployment (CD) Pipeline (`.github/workflows/cd.yml`)
1. **Staging Rollout**: Automatically deployed on pushes to `develop`.
2. **Production Rollout**: Controlled deployment on `main` requiring manual approval gate (`environment: production`):
   - **Pre-deployment Check**: Enforces pre-deployment backup and backup integrity check (`backup.sh`).
   - **Concurrency Lock**: Prevents concurrent deployments using mutex lock (`deployment/.deploy.lock`).
   - **Flyway Database Migration**: Validates and executes schema migrations cleanly.
   - **Health & Smoke Verification**: Polls `/actuator/health` and runs 8 automated post-deployment smoke tests (`smoke-test.sh`).
   - **Automated Rollback**: Immediately triggers `rollback.sh --auto` if health or smoke tests fail.
   - **Audit Trail**: Every deployment and rollback event is logged to `deployment/deployment-audit.log`.

### Operational Runbooks
- **Deployment Runbook**: [docs/deployment-runbook.md](docs/deployment-runbook.md)
- **Rollback Runbook**: [docs/rollback-runbook.md](docs/rollback-runbook.md)
- **Release Checklist**: [docs/release-checklist.md](docs/release-checklist.md)
- **Changelog**: [CHANGELOG.md](CHANGELOG.md)
