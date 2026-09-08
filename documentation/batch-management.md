# Batch Management — Technical Documentation

## 1. Overview
The Batch Management module manages training cohorts at RBG Institute. Each batch belongs to an academic course and tracks the batch number, daily timings, start and end dates, primary trainer, and lifecycle status.

The batch number is critical because it forms the unique prefix for student identifiers in Phase 5 (`RBG{batchNumber}{sequence}`).

---

## 2. Relational Entity & Fields

### Table: `batches`
| Column | Type | Constraints | Description |
|:---|:---|:---|:---|
| `id` | `BIGINT` | PRIMARY KEY, AUTO_INCREMENT | Internal batch identifier |
| `batch_number` | `INT` | NOT NULL, UNIQUE, POSITIVE | Unique cohort number (e.g. 76) |
| `batch_name` | `VARCHAR(100)` | NOT NULL | Human-readable cohort name |
| `course_id` | `BIGINT` | NOT NULL, FK to `courses.id` | Academic parent course |
| `start_date` | `DATE` | NOT NULL | Batch inception date |
| `end_date` | `DATE` | NULL | Estimated completion date |
| `timing` | `VARCHAR(50)` | NOT NULL | Daily class hours (e.g. "10:00 AM - 12:00 PM") |
| `trainer_name` | `VARCHAR(100)` | NULL | Primary assigned trainer |
| `status` | `VARCHAR(30)` | NOT NULL, DEFAULT 'PLANNED' | Lifecycle status |
| `created_at` | `TIMESTAMP` | NOT NULL | Audit timestamp |
| `updated_at` | `TIMESTAMP` | NOT NULL | Audit timestamp |
| `created_by` | `BIGINT` | NULL | Staff User ID |
| `updated_by` | `BIGINT` | NULL | Staff User ID |

---

## 3. Business & Security Rules

1. **Numeric Positive Batch Number**: `batchNumber` must be an integer > 0 (e.g. 76). Arbitrary alphanumeric identifiers are prohibited to guarantee student code determinism (`RBG760001`).
2. **Active Course Prerequisite**: New batches can only be initiated under active courses (`active = true`).
3. **Chronological Validity**: If provided, `endDate >= startDate`. End dates preceding start dates are rejected with HTTP 400.
4. **Lifecycle State Machine**:
   - `PLANNED` -> Upcoming batch accepting inquiries/admissions.
   - `ACTIVE` -> Ongoing cohort conducting lectures, attendance, and assessments.
   - `COMPLETED` -> Cohort graduated. Cannot transition back to `PLANNED`.
   - `CANCELLED` -> Cohort cancelled.
5. **Historical Integrity**: Completing a batch does not alter or remove enrolled students or historical attendance logs.
6. **Audit Logging**: Operations generate records in `audit_logs` with action codes: `BATCH_CREATED`, `BATCH_UPDATED`, `BATCH_STATUS_CHANGED`.

---

## 4. API Endpoints

| Method | Endpoint | Required Permission | Description |
|:---|:---|:---|:---|
| `GET` | `/api/batches` | `BATCH_VIEW` | Paginated batches with filters (course, status, search) |
| `GET` | `/api/batches/{id}` | `BATCH_VIEW` | Batch details by ID |
| `POST` | `/api/batches` | `BATCH_CREATE` | Schedule a new training batch |
| `PUT` | `/api/batches/{id}` | `BATCH_UPDATE` | Update batch information |
| `PATCH` | `/api/batches/{id}/status` | `BATCH_UPDATE` | Transition batch lifecycle status |

---

## 5. Role Access Matrix

| Role | View Batches | Create Batch | Edit Batch | Change Status |
|:---|:---:|:---:|:---:|:---:|
| `SUPER_ADMIN` | Yes | Yes | Yes | Yes |
| `ADMIN` | Yes | Yes | Yes | Yes |
| `TRAINER` | Yes | No | No | No |
| `COUNSELLOR` | Yes | No | No | No |
| `ACCOUNTS` | No | No | No | No |
| `PLACEMENT` | No | No | No | No |
| `VIEWER` | Yes | No | No | No |
