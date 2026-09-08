# RBG Institute Student Management System — Architectural Blueprint

## 1. System Overview & Core Principles

The **RBG Institute Student Management System** is an enterprise-tier web platform engineered for technical training institutes. It provides an end-to-end lifecycle for student admissions, batch scheduling, attendance tracking, exams, automated coding assessments, assignments, fees management, corporate hiring, and placements.

### Primary Architectural Invariants
1. **Single Source of Truth**: The MySQL database is the sole system of record. Excel is utilized strictly as an ingestion (import) and reporting/audit (export) transport layer via Apache POI.
2. **Layered Separation of Concerns**:
   ```
   React (MUI / TS) Frontend
            │ (HTTP REST JSON)
            ▼
     Spring Boot API Layer (Controllers + DTOs)
            │
      Service Layer (Business Logic & Authorization)
            │
     Data Access Layer (Spring Data JPA / Hibernate)
            │
       MySQL Relational Database (3NF Relational Model)
   ```
3. **Decoupled Identity**: Internal primary keys (`id` BIGINT AUTO_INCREMENT) are strictly decoupled from business-facing student codes (`RBG{batch}{seq}` e.g., `RBG760001`).
4. **Defense in Depth**: Zero-trust frontend validation paired with mandatory server-side Spring Security method-level and endpoint authorization (`@PreAuthorize`).

---

## 2. Technology Stack

| Component | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Runtime** | React + TypeScript | React 18, TS 5.5 | Type-safe, component-driven UI |
| **Build Tooling** | Vite | 5.4.x | Fast HMR and optimized production bundles |
| **Component Library**| Material UI (MUI) | 5.16.x | Enterprise UI system with custom institute theming |
| **Form Management**  | React Hook Form + Zod | 7.53.x / 3.23.x | Schema-driven client-side validation |
| **Data Viz**         | Recharts | 2.12.x | Placement funnels, attendance, and fee tracking charts |
| **Backend Framework**| Java / Spring Boot | Java 21 / Boot 3.3.x | High-throughput backend REST API |
| **Persistence**      | Spring Data JPA / Hibernate | 3.3.x | ORM with query optimization and declarative transactions |
| **Security**         | Spring Security 6 + JJWT | 6.x / JJWT 0.12.6 | Stateless JWT authentication and RBAC/Permission-based auth |
| **Office Exchange**  | Apache POI | 5.3.x | Streaming Excel (.xlsx) generation and validation |
| **Database**         | MySQL Community Edition | 5.7 / 8.0 | ACID-compliant relational storage engine |
| **Testing Suite**    | JUnit 5, Mockito, REST Assured, Playwright, Cucumber | - | Unit, integration, API, and BDD test automation |

---

## 3. High-Level System Architecture Diagram

```mermaid
graph TD
    subgraph Client ["Client Layer (Browser)"]
        React["React 18 + TypeScript (Vite)"]
        MUI["Material UI Design System"]
        Axios["Axios HTTP Client with Interceptors"]
    end

    subgraph ReverseProxy ["Edge Proxy"]
        Nginx["Nginx Reverse Proxy (:80 / :443)"]
    end

    subgraph Backend ["Spring Boot 3.3 Application Server (:8080)"]
        Security["Spring Security & JWT Filter"]
        Controllers["REST API Controllers (/api/*)"]
        Validation["Bean Validation (Jakarta Validation)"]
        Services["Domain Services (Business Logic)"]
        StudentSeq["Deterministic Student ID Generator (RBG + Batch + Seq)"]
        PoiService["Apache POI Import/Export Engine"]
        Repos["Spring Data JPA Repositories"]
    end

    subgraph Persistence ["Persistence Layer"]
        MySQL[("MySQL Database (InnoDB)")]
        FileStore[("Local Disk / Object Storage (/uploads)")]
    end

    React -->|HTTP Requests| Nginx
    Nginx -->|/api/*| Security
    Security --> Validation
    Validation --> Controllers
    Controllers --> Services
    Services --> StudentSeq
    Services --> PoiService
    Services --> Repos
    Repos -->|JDBC / Connection Pool| MySQL
    Services -->|Document Metadata & File Stream| FileStore
```

---

## 4. Student ID Generation Strategy

Student-facing IDs strictly follow the deterministic format:
$$\text{Student ID} = \text{"RBG"} + \text{BatchNumber} + \text{Format}(\text{SequenceNumber}, "0000")$$

### Generation Algorithm
1. A transaction begins with row-level locking on the batch or student sequence counter.
2. Query the highest sequence already allocated for that `batch_id`:
   ```sql
   SELECT MAX(CAST(SUBSTRING(student_code, 6) AS UNSIGNED))
   FROM students
   WHERE batch_id = :batchId;
   ```
3. If no records exist, sequence starts at `1` (`RBG760001`).
4. Format: `String.format("RBG%d%04d", batchNumber, nextSequence)`.
5. The `student_code` column is safeguarded with a `UNIQUE` constraint at the database level to ensure zero collision.

---

## 5. Security & Authorization Model

```
Users ──(M:N)──> Roles ──(M:N)──> Permissions
```

1. **Authentication**: `/api/auth/login` accepts `username`/`password`. Credentials are encrypted and matched against stored BCrypt hashes.
2. **Stateless JWT Tokens**: Upon successful login, an access token is issued containing username, user ID, role names, and specific permission claims.
3. **Endpoint Enforcement**:
   - Class-level and method-level enforcement: `@PreAuthorize("hasAuthority('STUDENT_CREATE')")`
   - Frontend route guards ensure users never see screens they cannot access, but backend guards act as the true security perimeter.
4. **Audit Logging**: Every mutation (create, update, delete, role reassignment, attendance edit) writes an immutable record to the `audit_logs` table.
