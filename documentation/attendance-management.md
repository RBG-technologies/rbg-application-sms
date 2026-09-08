# RBG Technologies — Attendance & Job Guarantee Management (Phase 6)

## 1. Overview
The Attendance Management module provides high-speed, transactional, dual-program attendance tracking for both **Main Course** cohorts and the institute's **Job Guarantee Program**.

---

## 2. Core Architectural Principle: Main Course ≠ Job Guarantee
A foundational business rule enforced throughout the database, service layer, and user interface:
- A student belongs to exactly one **Main Course** and **Batch** (e.g. `QA Automation`, `Batch 76`).
- **Job Guarantee** is an additional institutional program enrollment tracked via the `job_guarantee_enrollments` table.
- Enrolling a student into Job Guarantee:
  - **Does NOT** alter the student's main course or batch assignment.
  - **Does NOT** generate another student ID.
  - **Does NOT** duplicate student records in `students`.
  - Reuses the permanent RBG student code (e.g., `RBG760001`).
- The Job Guarantee cohort can therefore aggregate active students from across multiple main courses (e.g. QA Automation, Java Full Stack, DevOps).

---

## 3. Relational Schema & Flyway Migration `V17`
- **`job_guarantee_enrollments` Table**:
  - `id`: Primary key
  - `student_id`: Foreign key referencing `students.id` (ON DELETE RESTRICT)
  - `enrollment_date`, `start_date`, `end_date`: Program duration tracking
  - `status`: `ACTIVE`, `COMPLETED`, `DROPPED`, `INACTIVE`
  - Indexed on `student_id` and `status`
- **`attendance` Table**:
  - `id`: Primary key
  - `student_id`: References `students.id`
  - `attendance_date`: Date of record
  - `program_type`: `MAIN_COURSE` or `JOB_GUARANTEE`
  - `status`: `PRESENT`, `ABSENT`, `LEAVE`
  - Unique composite constraint: `uk_attendance_student_date_program UNIQUE (student_id, attendance_date, program_type)`
- **`institute_holidays` Table**:
  - `id`: Primary key
  - `holiday_date`: Date of event
  - `holiday_name`: Name or reason
  - `day_type`: `HOLIDAY`, `NO_CLASS`, `SUNDAY_OVERRIDE`
  - `program_type`: Scope (NULL for all programs, or specific program)

---

## 4. Calendar Day Types & Sunday Automation
1. **Sunday Automation**:
   - The system dynamically identifies Sundays using calendar date mathematics (`DayOfWeek.SUNDAY`).
   - Sunday is recognized as a non-class day by default. Students are **never** marked absent.
   - If a weekend workshop or extra class is scheduled, administrators can create a `SUNDAY_OVERRIDE` calendar event, allowing attendance to be marked.
2. **Holidays & No-Class**:
   - Explicit institutional holidays (e.g., Independence Day) and declared No-Class days (e.g., trainer unavailable) are excluded from student absence counts.

---

## 5. Attendance Calculation Business Rule
Authoritative formula implemented in backend `AttendanceServiceImpl`:
$$\text{Attendance \%} = \frac{\text{PRESENT}}{\text{PRESENT} + \text{ABSENT}} \times 100$$
- **Leave Exclusion**: Approved leaves (`LEAVE`) are strictly excluded from the denominator.
- Sundays, Holidays, and No-Class days are excluded and never treated as student absence.

---

## 6. REST API Endpoints
- `GET /api/attendance/batch/{batchId}?date=YYYY-MM-DD&programType=MAIN_COURSE`
- `GET /api/attendance/job-guarantee?date=YYYY-MM-DD&courseId=&batchId=&search=`
- `POST /api/attendance/bulk` — Atomic transactional bulk upsert
- `GET /api/attendance/student/{studentId}/summary`
- `GET /api/attendance/student/{studentId}/history`
- `GET /api/attendance/batch/{batchId}/summary`
- `GET /api/attendance/monthly-matrix?year=&month=&programType=&batchId=&courseId=`
- `GET /api/attendance/day-status?date=YYYY-MM-DD&programType=`
- `GET /api/job-guarantee/candidates?search=&courseId=&batchId=`
- `POST /api/job-guarantee/enrollments`
- `PUT /api/job-guarantee/enrollments/{id}/status`
- `GET /api/holidays`
- `POST /api/holidays`
- `DELETE /api/holidays/{id}`

---

## 7. Security & Permissions
Enforced strictly at the Spring Security method level:
- `ATTENDANCE_VIEW`: View daily/monthly attendance, summary, day status (`ADMIN`, `TRAINER`, `VIEWER`).
- `ATTENDANCE_CREATE`: Save or update daily bulk attendance (`ADMIN`, `TRAINER`).
- `ATTENDANCE_DELETE`: Delete calendar holiday events (`ADMIN`).
- `JOB_GUARANTEE_VIEW`: View candidate list and active enrollments (`ADMIN`, `TRAINER`, `COUNSELLOR`, `PLACEMENT`, `VIEWER`).
- `JOB_GUARANTEE_ENROLL`: Enroll students into Job Guarantee (`ADMIN`, `TRAINER`).
- `JOB_GUARANTEE_UPDATE`: Deactivate/update Job Guarantee status (`ADMIN`, `TRAINER`).
