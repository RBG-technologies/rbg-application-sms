# Course Management — Technical Documentation

## 1. Overview
The Course Management module manages the academic and professional training tracks offered by RBG Institute. Courses define the curriculum name, description, duration, and tuition fee structure, serving as the parent entity for all batches and student enrollments.

---

## 2. Relational Entity & Fields

### Table: `courses`
| Column | Type | Constraints | Description |
|:---|:---|:---|:---|
| `id` | `BIGINT` | PRIMARY KEY, AUTO_INCREMENT | Internal course identifier |
| `course_name` | `VARCHAR(100)` | NOT NULL, UNIQUE | Human-readable unique course title |
| `description` | `TEXT` | NULL | Syllabus and technology summary |
| `duration` | `VARCHAR(50)` | NOT NULL | Course lifespan (e.g. "6 Months", "12 Weeks") |
| `fee` | `DECIMAL(10,2)` | NOT NULL | Tuition fee in INR (must be >= 0.0) |
| `active` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | Status toggle |
| `created_at` | `TIMESTAMP` | NOT NULL | Audit timestamp |
| `updated_at` | `TIMESTAMP` | NOT NULL | Audit timestamp |
| `created_by` | `BIGINT` | NULL | Staff User ID |
| `updated_by` | `BIGINT` | NULL | Staff User ID |

---

## 3. Business & Security Rules

1. **Case-Insensitive Uniqueness**: Course names must be distinct regardless of casing (e.g. `Java Full Stack`, `java full stack`, `JAVA FULL STACK` cannot coexist).
2. **Non-Negative Fees**: Fees are modeled as `BigDecimal` and validated with `@DecimalMin("0.0")`.
3. **Deactivation over Physical Deletion**: Courses are not physically deleted when historical batches or students exist. Deactivation (`active = false`) prevents selection when creating new batches while preserving all relational history.
4. **Audit Logging**: Operations generate records in `audit_logs` with action codes: `COURSE_CREATED`, `COURSE_UPDATED`, `COURSE_ACTIVATED`, `COURSE_DEACTIVATED`.

---

## 4. API Endpoints

| Method | Endpoint | Required Permission | Description |
|:---|:---|:---|:---|
| `GET` | `/api/courses` | `COURSE_VIEW` | Paginated, filterable course list |
| `GET` | `/api/courses/active` | `COURSE_VIEW` | Active courses list for batch dropdowns |
| `GET` | `/api/courses/{id}` | `COURSE_VIEW` | Course details by ID |
| `GET` | `/api/courses/{id}/batches` | `COURSE_VIEW` | Batches scheduled under this course |
| `POST` | `/api/courses` | `COURSE_CREATE` | Create a new academic course |
| `PUT` | `/api/courses/{id}` | `COURSE_UPDATE` | Update course syllabus, duration, or fee |
| `PATCH` | `/api/courses/{id}/status` | `COURSE_UPDATE` | Toggle course active status |

---

## 5. Role Access Matrix

| Role | View Courses | Create Course | Edit Course | Activate/Deactivate |
|:---|:---:|:---:|:---:|:---:|
| `SUPER_ADMIN` | Yes | Yes | Yes | Yes |
| `ADMIN` | Yes | Yes | Yes | Yes |
| `TRAINER` | Yes | No | No | No |
| `COUNSELLOR` | Yes | No | No | No |
| `ACCOUNTS` | Yes | No | No | No |
| `PLACEMENT` | Yes | No | No | No |
| `VIEWER` | Yes | No | No | No |
