# RBG Institute Student Management System

A multi-user enterprise student management web application designed for educational and professional training institutes.

---

## 1. Project Structure

```
Application/
├── .gitignore
├── .env.example
├── README.md
├── backend/                                # Spring Boot 3.3 Backend (Java 21)
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/rbg/institute/
│       │   │   ├── config/                # DataInitializer, CorsConfig
│       │   │   ├── controller/            # AuthController, UserController, RoleController, PermissionController
│       │   │   ├── dto/                   # Request & Response DTOs
│       │   │   ├── entity/                # JPA Entities with 3NF mappings
│       │   │   ├── enums/                 # Java status & mode enums
│       │   │   ├── exception/             # GlobalExceptionHandler, Custom Exceptions
│       │   │   ├── repository/            # Spring Data JPA repositories
│       │   │   ├── security/              # JWT, CustomUserDetails, SecurityConfig
│       │   │   ├── service/               # AuthService, UserService, RoleService, AuditService
│       │   │   └── RbgInstituteApplication.java
│       │   └── resources/
│       │       ├── application.yml        # Base configuration & Flyway settings
│       │       ├── application-dev.yml    # Development profile (rbg_technologies DB)
│       │       ├── application-prod.yml   # Production profile (env-driven secrets)
│       │       └── db/migration/          # Flyway migrations (V1 through V16)
│       └── test/                          # Comprehensive unit, JPA, & security integration tests
├── frontend/                               # React 18 + TypeScript + Material UI (Vite)
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── e2e/                               # Playwright authentication and authorization tests
│   └── src/
│       ├── api/                           # Axios client with JWT refresh interceptors
│       ├── components/                    # ProtectedRoute, PermissionGuard
│       ├── context/                       # AuthContext & state provider
│       ├── layouts/                       # MainLayout with permission-based drawer navigation
│       ├── pages/                         # LoginPage, DashboardPage, UsersPage, ProfilePage, UnauthorizedPage
│       └── types/                         # TypeScript interfaces
├── database/
│   ├── schema.sql                         # Standalone relational schema script
│   └── seed.sql                           # Seed reference data
├── documentation/
│   ├── architecture.md                    # System architecture blueprint
│   ├── database-design.md                 # ER model, indexing strategy, constraint rules
│   └── security.md                        # Phase 3: Authentication, Authorization & Security
└── deployment/
    └── docker-compose.yml                 # Local MySQL 8 Docker setup
```

---

## 2. Environment Variables

Configure environment variables in `.env` or system environment:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `rbg_technologies` | Database name |
| `DB_USERNAME` | `root` | Database username |
| `DB_PASSWORD` | `root` | Database password |
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile (`dev` or `prod`) |
| `SERVER_PORT` | `8080` | Spring Boot backend port |
| `JWT_SECRET` | *(64-char base64 key)* | HMAC-SHA256 signature secret for JWT access tokens |
| `JWT_EXPIRATION_MINUTES` | `30` | Access token lifespan in minutes |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | `7` | Refresh token lifespan in days |
| `FRONTEND_URL` | `http://localhost:5173,http://localhost:3000` | Allowed CORS origins for frontend client |

---

## 3. Getting Started & Running the Project

### Database Setup (Local MySQL)
Ensure MySQL is running on port `3306`:
```sql
CREATE DATABASE IF NOT EXISTS rbg_technologies CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Running Backend with Flyway Migrations:
```bash
cd backend
mvn clean test        # Runs Flyway migrations and executes all 21 integration tests
mvn spring-boot:run   # Starts API server on http://localhost:8080
```
*Flyway automatically applies pending migrations (`V1__` through `V16__`) and `DataInitializer` bootstraps initial staff accounts.*

### Running Frontend:
```bash
cd frontend
npm install
npm run dev           # Starts Vite dev server on http://localhost:5173
```

---

## 4. Default Development Credentials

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
