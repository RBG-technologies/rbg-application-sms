# RBG Institute Student Management System — Database Design & ER Specification

## 1. Database Overview & Core Principles

- **Database Name**: `rbg_technologies`
- **Engine**: MySQL 8.0+ / MySQL 5.7+ (InnoDB)
- **Character Set / Collation**: `utf8mb4` / `utf8mb4_unicode_ci`
- **Architecture Model**: 3NF Normalized Relational Model
- **Migration & Versioning Engine**: Flyway (`db/migration/V1__*.sql` through `V14__*.sql`)
- **Single Source of Truth**: The MySQL database is the sole system of record. Excel is utilized strictly for external ingestion (import) and reporting/audit (export) via Apache POI.

---

## 2. Text ER Diagram

```
[USERS] 1 ────────────< [USER_ROLES] >──────────── N [ROLES]
   │                                                    │
   │                                                    ▼
   │ 1                                           [ROLE_PERMISSIONS]
   ├───────< [BATCHES] (as Trainer/Creator)             ▲
   ├───────< [ATTENDANCE] (as Marker)                   │
   ├───────< [PAYMENTS] (as Cashier)               [PERMISSIONS]
   │
[COURSES] 1 ──────────< [BATCHES] 1 ────────────< [STUDENTS]
                              │                       │
                              ├─────1 [BATCH_STUDENT_SEQUENCES]
                              │                       ├─────< [ATTENDANCE]
                              │                       ├─────< [EXAM_RESULTS]
                              │                       ├─────< [CODING_RESULTS]
                              │                       ├─────< [ASSIGNMENT_SUBMISSIONS]
                              │                       ├─────1 [STUDENT_FEES] 1 ──< [PAYMENTS]
                              │                       ├─────< [INTERVIEWS]
                              │                       ├─────< [PLACEMENTS]
                              │                       └─────< [STUDENT_DOCUMENTS]
                              │
                              ├─────< [EXAMS] 1 ──────< [EXAM_RESULTS]
                              ├─────< [CODING_TESTS] 1 < [CODING_RESULTS]
                              └─────< [ASSIGNMENTS] 1  < [ASSIGNMENT_SUBMISSIONS]

[COMPANIES] 1 ────────┬─────────────────────< [INTERVIEWS]
                      └─────────────────────< [PLACEMENTS]

[SYSTEM_SETTINGS] (Configurable threshold rules: attendance, exam, coding, assignment)
[AUDIT_LOGS]       (Immutable security, data change, and access log stream)
```

---

## 3. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : "assigned"
    ROLES ||--o{ USER_ROLES : "belongs to"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "included in"

    COURSES ||--o{ BATCHES : "offers"
    BATCHES ||--o{ STUDENTS : "enrolls"
    BATCHES ||--|| BATCH_STUDENT_SEQUENCES : "allocates sequence"

    STUDENTS ||--o{ ATTENDANCE : "marked for"
    BATCHES ||--o{ EXAMS : "conducted for"
    EXAMS ||--o{ EXAM_RESULTS : "scores"
    STUDENTS ||--o{ EXAM_RESULTS : "obtained by"

    BATCHES ||--o{ CODING_TESTS : "assigned to"
    CODING_TESTS ||--o{ CODING_RESULTS : "evaluates"
    STUDENTS ||--o{ CODING_RESULTS : "submitted by"

    BATCHES ||--o{ ASSIGNMENTS : "given to"
    ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : "tracks"
    STUDENTS ||--o{ ASSIGNMENT_SUBMISSIONS : "completed by"

    STUDENTS ||--|| STUDENT_FEES : "billed to"
    STUDENT_FEES ||--o{ PAYMENTS : "remits"

    COMPANIES ||--o{ INTERVIEWS : "sponsors"
    STUDENTS ||--o{ INTERVIEWS : "attends"

    COMPANIES ||--o{ PLACEMENTS : "employs"
    STUDENTS ||--o{ PLACEMENTS : "placed in"

    STUDENTS ||--o{ STUDENT_DOCUMENTS : "attached to"
    USERS ||--o{ AUDIT_LOGS : "recorded by"
```

---

## 4. Flyway Migrations Inventory

| Version | Migration Script | Description |
| :--- | :--- | :--- |
| **V1** | `V1__create_users_roles_permissions.sql` | `users`, `roles`, `permissions`, `user_roles`, `role_permissions` |
| **V2** | `V2__create_courses_and_batches.sql` | `courses` and `batches` tables with foreign keys and indexes |
| **V3** | `V3__create_students.sql` | `students` table with `student_code` unique constraint |
| **V4** | `V4__create_attendance.sql` | `attendance` table with unique key `(student_id, attendance_date)` |
| **V5** | `V5__create_exams_and_results.sql` | `exams` and `exam_results` with unique key `(exam_id, student_id)` |
| **V6** | `V6__create_coding_tests_and_results.sql` | `coding_tests` and `coding_results` with unique key `(coding_test_id, student_id)` |
| **V7** | `V7__create_assignments.sql` | `assignments` and `assignment_submissions` with unique key `(assignment_id, student_id)` |
| **V8** | `V8__create_fees_and_payments.sql` | `student_fees` and immutable `payments` ledger |
| **V9** | `V9__create_companies_interviews_placements.sql` | `companies`, `interviews`, and `placements` tables |
| **V10** | `V10__create_student_documents.sql` | `student_documents` metadata tracking |
| **V11** | `V11__create_audit_logs.sql` | `audit_logs` table with JSON state tracking |
| **V12** | `V12__create_system_settings.sql` | `system_settings` dynamic key-value table |
| **V13** | `V13__create_batch_student_sequences.sql` | `batch_student_sequences` atomic sequential generator table |
| **V14** | `V14__seed_initial_data.sql` | Seed initial roles, permissions, role-permissions, courses, settings |

---

## 5. Student ID Generation Strategy

Student-facing IDs strictly follow the deterministic format:
$$\text{Student ID} = \text{"RBG"} + \text{BatchNumber} + \text{Format}(\text{SequenceNumber}, "0000")$$

### Generation Flow
1. Batch sequence is managed atomically in `batch_student_sequences`.
2. A database transaction acquires a pessimistic write lock:
   ```sql
   SELECT current_sequence FROM batch_student_sequences WHERE batch_id = :batchId FOR UPDATE;
   ```
3. The sequence increments safely without race conditions or duplicates:
   ```sql
   UPDATE batch_student_sequences SET current_sequence = current_sequence + 1 WHERE batch_id = :batchId;
   ```
4. Formatted code: `RBG` + `76` + `0001` $\rightarrow$ `RBG760001`.
5. Database `UNIQUE` constraint on `students.student_code` guarantees zero collisions even across distributed nodes.

---

## 6. Indexing & Optimization Strategy

1. **Student Lookups**:
   - `idx_students_student_code` on `students(student_code)` (UNIQUE)
   - `idx_students_phone` on `students(phone)`
   - `idx_students_email` on `students(email)`
   - `idx_students_batch_id` on `students(batch_id)`
2. **Batches**:
   - `idx_batches_batch_number` on `batches(batch_number)` (UNIQUE)
   - `idx_batches_course_id` on `batches(course_id)`
3. **Attendance**:
   - `uk_attendance_student_date` on `attendance(student_id, attendance_date)` (UNIQUE composite)
   - `idx_attendance_date` on `attendance(attendance_date)`
4. **Academics**:
   - `uk_exam_results_exam_student` on `exam_results(exam_id, student_id)` (UNIQUE composite)
   - `uk_coding_results_test_student` on `coding_results(coding_test_id, student_id)` (UNIQUE composite)
   - `uk_submissions_assignment_student` on `assignment_submissions(assignment_id, student_id)` (UNIQUE composite)
5. **Financial Ledger**:
   - `idx_payments_student_fee_id` on `payments(student_fee_id)`
   - `idx_payments_date` on `payments(payment_date)`
6. **Auditing**:
   - `idx_audit_logs_user_id` on `audit_logs(user_id)`
   - `idx_audit_logs_entity` on `audit_logs(entity_name, entity_id)`
   - `idx_audit_logs_created_at` on `audit_logs(created_at)`

---

## 7. Backup & Restore Strategy

### Logical Backups:
```bash
# Full database backup
mysqldump -u root -p --single-transaction --routines --triggers rbg_technologies > rbg_technologies_backup_$(date +%F).sql

# Restore procedure
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS rbg_technologies;"
mysql -u root -p rbg_technologies < rbg_technologies_backup_YYYY-MM-DD.sql
```
