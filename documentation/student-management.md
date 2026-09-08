# Student Management & RBG Student ID Generation — Technical Documentation

## 1. Overview
The Student Management module is the central operational core of the **RBG Institute Student Management System**. It manages candidate admissions, records academic backgrounds, captures job guarantee enrollment, tracks multi-stage statuses (`ACTIVE`, `PLACED`, `COMPLETED`, `DROPPED`, `INACTIVE`), and automatically issues deterministic, sequential human-facing student identifiers.

---

## 2. RBG Student ID Generation Architecture

### A. The Identifier Formula
Each student receives a human-facing student code generated strictly by the backend:

$$\text{Student Code} = \text{"RBG"} + \text{Batch Number} + \text{4-Digit Sequence}$$

#### Examples:
* **Batch 76**:
  * Student 1: `RBG760001`
  * Student 2: `RBG760002`
  * Student 3: `RBG760003`
* **Batch 77**:
  * Student 1: `RBG770001`
  * Student 2: `RBG770002`

### B. Concurrency Strategy & Row-Level Locking
To prevent duplicate IDs or race conditions when multiple staff members register candidates simultaneously, the sequence is managed via the `batch_student_sequences` table using JPA **pessimistic write locking**:

```sql
SELECT * FROM batch_student_sequences WHERE batch_id = ? FOR UPDATE;
```

```
Thread A ──▶ [Acquires Lock on Batch 76 Sequence (Seq: 4)] ──▶ RBG760005 ──▶ Updates Seq to 5 ──▶ [Releases Lock]
Thread B ──▶ [Waits for Lock on Batch 76 Sequence] ─────────▶ Acquires Lock (Seq: 5) ──▶ RBG760006 ──▶ Releases Lock
```

### C. Immutability Principle
Once generated and assigned at registration, `student_code` is permanently immutable:
* Editing student personal details (name, phone, address, college) preserves the code.
* Reassigning a student to another cohort preserves the initial registration code to maintain consistent institute records and audit trails.

---

## 3. Relational Entity & Fields

### Table: `students`
| Column | Type | Constraints | Description |
|:---|:---|:---|:---|
| `id` | `BIGINT` | PRIMARY KEY, AUTO_INCREMENT | Internal primary key (never exposed as public student ID) |
| `student_code` | `VARCHAR(30)` | NOT NULL, UNIQUE | Public sequential ID (`RBG760001`) |
| `full_name` | `VARCHAR(100)` | NOT NULL | Student's full legal name |
| `phone` | `VARCHAR(20)` | NOT NULL, UNIQUE | Primary contact number |
| `email` | `VARCHAR(120)` | NOT NULL, UNIQUE | Official email address |
| `date_of_birth` | `DATE` | NULL | Date of birth |
| `gender` | `VARCHAR(20)` | NOT NULL | `MALE`, `FEMALE`, `OTHER` |
| `address` | `TEXT` | NULL | Residential address |
| `emergency_contact` | `VARCHAR(20)` | NULL | Parent / guardian phone |
| `qualification` | `VARCHAR(100)` | NOT NULL | Highest degree (e.g. B.Tech) |
| `stream` | `VARCHAR(100)` | NULL | Branch (e.g. Computer Science) |
| `passed_out_year` | `INT` | NULL | Graduation year (1980 - 2050) |
| `college_name` | `VARCHAR(200)` | NULL | Graduating institution |
| `experience_type` | `VARCHAR(30)` | NOT NULL | `FRESHER`, `EXPERIENCED` |
| `job_guarantee` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | Enrolled in 100% placement track |
| `batch_id` | `BIGINT` | NOT NULL, FK to `batches.id` | Assigned cohort |
| `status` | `VARCHAR(30)` | NOT NULL, DEFAULT 'ACTIVE' | Lifecycle state |
| `photo_path` | `VARCHAR(255)` | NULL | Profile photo path |
| `created_at` | `TIMESTAMP` | NOT NULL | Audit timestamp |
| `updated_at` | `TIMESTAMP` | NOT NULL | Audit timestamp |
| `created_by` | `BIGINT` | NULL | Staff User ID |
| `updated_by` | `BIGINT` | NULL | Staff User ID |

---

## 4. API Endpoints

| Method | Endpoint | Required Permission | Description |
|:---|:---|:---|:---|
| `GET` | `/api/students` | `STUDENT_VIEW` | Paginated search with course, batch, status, and job guarantee filters |
| `GET` | `/api/students/{id}` | `STUDENT_VIEW` | Full student profile by internal ID |
| `GET` | `/api/students/code/{code}` | `STUDENT_VIEW` | Full student profile by human-facing code (`RBG760001`) |
| `POST` | `/api/students` | `STUDENT_CREATE` | Register student, generating next sequential ID |
| `PUT` | `/api/students/{id}` | `STUDENT_UPDATE` | Update candidate information |
| `PATCH` | `/api/students/{id}/status` | `STUDENT_UPDATE` | Update student lifecycle status |

---

## 5. Role Access Matrix

| Role | View Students | Register Student | Edit Student | Update Status |
|:---|:---:|:---:|:---:|:---:|
| `SUPER_ADMIN` | Yes | Yes | Yes | Yes |
| `ADMIN` | Yes | Yes | Yes | Yes |
| `TRAINER` | Yes | No | No | No |
| `COUNSELLOR` | Yes | Yes | Yes | No |
| `ACCOUNTS` | Yes | No | No | No |
| `PLACEMENT` | Yes | No | No | Yes (Placed) |
| `VIEWER` | Yes | No | No | No |
