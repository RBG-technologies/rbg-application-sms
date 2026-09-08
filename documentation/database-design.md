# RBG Institute Student Management System — Database Design & ER Specification

## 1. Entity-Relationship Model Overview

The database design adheres strictly to Third Normal Form (3NF) to eliminate data redundancy and prevent update anomalies. High-volume transactional data (such as attendance, marks, submissions, and payments) are partitioned logically across dedicated relationship tables.

---

## 2. Text ER Diagram

```
[USERS] 1 ────────────< [USER_ROLES] >──────────── N [ROLES]
   │                                                    │
   │                                                    ▼
   │ 1                                           [ROLE_PERMISSIONS]
   ├───────< [BATCHES] (as Trainer)                     ▲
   ├───────< [ATTENDANCE] (as Marker)                   │
   ├───────< [PAYMENTS] (as Cashier)               [PERMISSIONS]
   │
[COURSES] 1 ──────────< [BATCHES] 1 ────────────< [STUDENTS]
                              │                       │
                              │                       ├─────< [ATTENDANCE]
                              │                       ├─────< [EXAM_RESULTS]
                              │                       ├─────< [CODING_RESULTS]
                              │                       ├─────< [ASSIGNMENT_SUBMISSIONS]
                              │                       ├─────1 [STUDENT_FEES] 1 ──< [PAYMENTS]
                              │                       ├─────< [INTERVIEWS]
                              │                       └─────< [STUDENT_DOCUMENTS]
                              │
                              ├─────< [EXAMS] 1 ──────< [EXAM_RESULTS]
                              ├─────< [CODING_TESTS] 1 < [CODING_RESULTS]
                              └─────< [ASSIGNMENTS] 1  < [ASSIGNMENT_SUBMISSIONS]

[COMPANIES] 1 ──────────────────────────────< [INTERVIEWS]

[SYSTEM_SETTINGS] (Standalone Key-Value Config)
[AUDIT_LOGS]       (System-wide Event Stream)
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
    USERS ||--o{ BATCHES : "conducts as trainer"
    BATCHES ||--o{ STUDENTS : "enrolls"
    COURSES ||--o{ STUDENTS : "registered under"

    STUDENTS ||--o{ ATTENDANCE : "marked for"
    BATCHES ||--o{ ATTENDANCE : "held in"
    USERS ||--o{ ATTENDANCE : "recorded by"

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
    STUDENTS ||--o{ PAYMENTS : "remits"
    USERS ||--o{ PAYMENTS : "collected by"

    COMPANIES ||--o{ INTERVIEWS : "sponsors"
    STUDENTS ||--o{ INTERVIEWS : "attends"
    USERS ||--o{ INTERVIEWS : "scheduled by"

    STUDENTS ||--o{ STUDENT_DOCUMENTS : "attached to"
    USERS ||--o{ AUDIT_LOGS : "performed by"
```

---

## 4. Key Entities and Column Specifications

### A. Students (`students`)
- `id` (BIGINT, PK, Auto-increment)
- `student_code` (VARCHAR(30), UNIQUE, Indexed) — e.g. `RBG760001`
- `full_name` (VARCHAR(100), NOT NULL)
- `phone` (VARCHAR(20), UNIQUE, NOT NULL, Indexed)
- `email` (VARCHAR(120), UNIQUE, NOT NULL, Indexed)
- `gender` (ENUM('MALE', 'FEMALE', 'OTHER'), NOT NULL)
- `course_id` (BIGINT, FK -> courses.id)
- `batch_id` (BIGINT, FK -> batches.id, Indexed)
- `status` (ENUM('ACTIVE', 'INACTIVE', 'COMPLETED', 'DROPPED', 'PLACED'), Indexed)
- `has_job_guarantee` (BOOLEAN, DEFAULT FALSE)

### B. Batches (`batches`)
- `id` (BIGINT, PK, Auto-increment)
- `batch_number` (INT, UNIQUE, NOT NULL, Indexed) — e.g. `76`
- `batch_name` (VARCHAR(100), NOT NULL)
- `course_id` (BIGINT, FK -> courses.id)
- `trainer_id` (BIGINT, FK -> users.id)
- `timing` (VARCHAR(50), NOT NULL)
- `start_date` (DATE, NOT NULL)
- `status` (ENUM('UPCOMING', 'ACTIVE', 'COMPLETED', 'ON_HOLD'))

### C. Attendance (`attendance`)
- `id` (BIGINT, PK)
- `student_id` (BIGINT, FK -> students.id)
- `batch_id` (BIGINT, FK -> batches.id)
- `attendance_date` (DATE, NOT NULL)
- `status` (ENUM('PRESENT', 'ABSENT', 'LEAVE'))
- **Composite Unique Constraint**: `(student_id, batch_id, attendance_date)` ensures no duplicate marks for the same day.

### D. Financials (`student_fees` & `payments`)
- `student_fees`: Stores aggregated snapshot (`total_fee`, `discount_amount`, `final_fee`, `paid_amount`, `pending_amount`).
- `payments`: Immutable ledger of every transaction (`payment_id`, `student_id`, `amount`, `payment_mode`, `transaction_reference`, `created_by`, `created_at`).

---

## 5. Indexing & Optimization Strategy

1. **Covering Searches**: `idx_students_code`, `idx_students_phone`, and `idx_students_email` allow instant search resolution with sub-millisecond latency.
2. **Filtering by Group**: Foreign key indexes on `batch_id` and `course_id` speed up list queries and attendance lookups.
3. **Date Filtering**: Indexes on `attendance_date`, `exam_date`, and `payment_date` enable fast report exports and dashboard aggregates without full table scans.
