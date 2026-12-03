# RBG Technologies / RBG Institute Student Management System
## Phase 20 — Advanced Student & Management Features Documentation

**Document Version:** 1.0.0  
**Implementation Milestone:** Phase 20  
**Scope:** High-Value Student Management, Document Vault, Certification, Batch 360, Counselling Follow-ups, Bulk Import, and Management Analytics  

---

### 1. Executive Summary

Phase 20 introduces targeted, high-value administrative and operational capabilities to the RBG Technologies Student Management System. Designed specifically for day-to-day use by Institute Administrators, Faculty Trainers, Student Counsellors, and Accounts Officers, Phase 20 streamlines student lifecycle tracking, prevents duplicate student entries, provides a secure digital document repository, governs course completion certificates, facilitates batch capacity planning, and equips institute management with real-time operational analytics.

Architecture principles strictly maintained:
- **Core Stack**: React + Spring Boot + MySQL + Nginx + Docker.
- **No Overbuilding**: No external message brokers (Kafka), distributed caches (Redis), Kubernetes, or heavy HR/CRM/accounting modules.
- **Business Rule Invariance**:
  - Deterministic Student ID format: `RBG{batchNumber}{sequentialId}` (immutable).
  - Authoritative Attendance Formula: $\frac{\text{PRESENT}}{\text{PRESENT} + \text{ABSENT}} \times 100$ (Leaves and Holidays excluded).
  - Multi-Criteria Placement & Course Eligibility: Attendance $\ge 80\%$, Exam Average $\ge 70\%$, Zero Fee Balance.
  - Fail-safe Notification Dispatch: Informational alerts never roll back financial or academic transactions.

---

### 2. Enhancement Backlog Classification

Every feature in Phase 20 was vetted against operational requirements from Phase 17 UAT and Phase 18 workflow optimization:

| Enhancement Item | Module | Business Value | Status in Phase 20 |
|---|---|---|---|
| **Student Document Vault** | Student Management | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Profile Completeness & Data Quality** | Student Management | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Duplicate Student Detection** | Student Management | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Student Activity Timeline** | Student 360 | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Internal Student Notes** | Counselling & Faculty | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Student Follow-ups Dashboard** | Operations & Counselling | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Batch 360 Operational Console** | Batch Management | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Batch Capacity & Trainer Allocation** | Academics & Operations | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Management & Operations Analytics** | Executive Dashboard | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Bulk Student Excel Import** | Admissions / Operations | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **Course Completion Certificates** | Academic Certification | **HIGH BUSINESS VALUE** | **IMPLEMENTED** |
| **WhatsApp Business API** | Communication | FUTURE / DEFERRED | Post-Release Roadmap |
| **SMS Gateway Integration** | Communication | FUTURE / DEFERRED | Post-Release Roadmap |
| **Printable Student ID Card PDF** | Student Services | FUTURE / DEFERRED | Post-Release Roadmap |
| **Parent / Sponsor Portal** | Student Services | FUTURE / DEFERRED | Post-Release Roadmap |
| **Corporate Recruiter Drive Scheduler** | Placements | FUTURE / DEFERRED | Post-Release Roadmap |

---

### 3. Student Management & Data Quality

#### 3.1 Student Profile Completeness
The completeness engine inspects essential profile attributes and calculates an objective percentage:
- **Scored Fields (10% each, total 100%)**:
  1. Full Name
  2. Verified Phone Number
  3. Valid Email Address
  4. Date of Birth & Gender
  5. Residential Address
  6. Emergency Contact Person & Phone
  7. Academic Qualification
  8. Academic Stream & Passed Out Year
  9. Assigned Batch & Main Course
  10. Student Photo / Avatar
- **Classification Bands**:
  - `POOR` (< 60%): Missing critical communication or academic baseline.
  - `FAIR` (60% – 79%): Basic profile present; missing emergency contact, address, or qualification details.
  - `GOOD` (80% – 99%): Profile complete for academic and financial tracking.
  - `COMPLETE` (100%): All fields verified.

#### 3.2 Duplicate Student Detection
Before registering a student, the system inspects existing database records:
- **Matching Criteria**: Phone number match, Email address match (case-insensitive), or composite name + phone.
- **Workflow**:
  - During manual creation or Excel import, matches trigger a non-blocking confirmation dialog displaying the existing student's code, full name, phone, and batch.
  - **Zero Auto-Merge Policy**: System never automatically merges student records to avoid corrupting financial ledger history, attendance records, or exam attempts.

#### 3.3 Student Activity Timeline
Student 360 features an aggregated, chronological timeline uniting events across modules:
- Enrolled in batch with assigned ID.
- Fee installment payments recorded with receipt number.
- Online exam attempts published with scores.
- Document vault uploads and version increments.
- Counselling notes and scheduled follow-ups.
- Course completion certificate issuance (including override markers).

#### 3.4 Internal Student Notes
Staff can record internal notes categorized into:
- `COUNSELLING`: Career guidance, personal grievances, academic mentoring.
- `ACADEMIC`: Performance feedback, mock test observations.
- `FEE`: Installment commitment dates, financial concession records.
- `ADMINISTRATIVE`: Document follow-up, compliance notices.
- **Privacy Rule**: Notes are permission-gated (`FOLLOW_UP_VIEW`) and are never exposed to students.

---

### 4. Student Document Vault

#### 4.1 Storage & Architecture
- Binary files are stored in a protected local directory (`uploads/student_documents/`) outside public web roots.
- All file access requires JWT authentication, permission verification (`STUDENT_VIEW`), and student-ownership or administrative authorization.
- Supported Document Types: `AADHAAR_ID`, `EDUCATION_CERTIFICATE`, `RESUME`, `PHOTO`, `OFFER_LETTER`, `EXPERIENCE_CERTIFICATE`, `OTHER`.

#### 4.2 Security Safeguards
1. **MIME & Extension Whitelist**: PDF, JPEG, PNG, DOCX only. Executable extensions (`.exe`, `.sh`, `.bat`, `.jar`, `.php`) are strictly blocked.
2. **Path Traversal Protection**: Uploaded file paths are sanitized, preventing directory traversal (`../`).
3. **Safe Storage Naming**: Files are saved as `{studentId}_{documentType}_{timestamp}_{safeName}`.
4. **Size Limitation**: Strict 10MB maximum upload limit enforced at both Spring Boot and Nginx levels.
5. **Versioning**: Re-uploading a document of an existing type archives the previous version (`status = ARCHIVED`) and increments the active version number (`v2`, `v3`).

---

### 5. Course Completion & Certification

#### 5.1 Eligibility Evaluation
Certificates can only be issued to students who have achieved institute completion standards:
1. **Attendance**: $\ge 80\%$ (or course threshold).
2. **Examination Average**: $\ge 70\%$ across published assessments.
3. **Financial Standing**: ₹0 outstanding fee balance.

#### 5.2 Certificate Numbering
Unique, immutable certificate numbers are generated:
$$\text{CERT-RBG-}\{\text{YEAR}\}-\{\text{BATCH}\}-\{\text{SEQUENTIAL\_ID}\}$$
Example: `CERT-RBG-2026-76-0001`

#### 5.3 Administrative Override with Mandatory Audit
Management may approve certificate issuance for students with marginal attendance due to authorized medical leave:
- Requires explicit `CERTIFICATE_GENERATE` permission.
- Mandatory override reason text required (minimum 10 characters).
- Automatically logged in `audit_logs` with actor ID, timestamp, and justification reason.
- Marked visibly with an "Authorized Override" badge on the certificate record.

#### 5.4 Secure Verification
- Endpoint: `GET /api/certificates/verify/{certificateNumber}`.
- Returns student code, full name, course, batch, issue date, and institute authenticity marker without exposing sensitive personal data (phone, address, fees).

---

### 6. Batch 360 & Capacity Planning

#### 6.1 Batch 360 Operational Console
Provides a centralized modal for batch supervisors:
- **Capacity Management**:
  - `Max Capacity`: Default 30 (configurable per batch).
  - `Current Students`: Active enrolled students count.
  - `Available Seats`: $\max(0, \text{Capacity} - \text{Students})$.
  - `Occupancy Percentage`: $\frac{\text{Current Students}}{\text{Max Capacity}} \times 100$.
- **Trainer Allocation**: Assigns an active faculty user (`TRAINER` role) as the responsible batch mentor.
- **Academic Performance**: Real-time batch attendance average and exam average.
- **Direct Student Roster**: Filterable list with instant links to Student 360.

---

### 7. Student Follow-ups & Counselling Console

#### 7.1 Operational Purpose
Helps counsellors, trainers, and accounts personnel manage timely student interactions:
- **Statuses**: `PENDING`, `COMPLETED`, `CANCELLED`.
- **Purposes**:
  - `FEE_FOLLOWUP`: Collection reminders and installment arrangements.
  - `ATTENDANCE_FOLLOWUP`: Absentees or low-attendance intervention.
  - `COUNSELLING`: Personal and career counselling.
  - `COURSE_INQUIRY`: Upskilling or module progression inquiries.
  - `PLACEMENT_FOLLOWUP`: Resume polishing and interview readiness.
- **KPI Summary Cards**: Total Follow-ups, Due Today, Overdue Pending, Completed.

#### 7.2 Phase 19 Notification Linkage
Follow-ups due within 24 hours trigger an in-app `FOLLOW_UP_DUE` notification directly to the assigned staff member's notification bell.

---

### 8. Bulk Student Excel Import

#### 8.1 Workflow
```text
Download Excel Template (.xlsx)
              │
              ▼
   Populate Student Records
              │
              ▼
    Upload to System
              │
              ▼
 Server-Side Validation & Preview
              │
              ▼
    Review Error Matrix
              │
              ▼
 Transactional Sequential Import
```

#### 8.2 Validation Rules
- Mandatory columns: Full Name, Phone, Email, Batch Number, Qualification.
- Phone validation: 10 digits; duplicate check against database.
- Email validation: Valid RFC format; duplicate check against database.
- Batch validation: Batch number must exist and be in `ACTIVE` or `UPCOMING` status.
- **Backend ID Generation**: Student IDs are generated server-side using the immutable sequence generator (`RBG{batchNumber}{sequence}`). No external IDs from Excel are accepted.

---

### 9. Management & Operations Analytics

Available directly on the executive Dashboard for `SUPER_ADMIN` and `ADMIN`:
- **Cohort Metrics**:
  - Total Enrolled Students.
  - Active vs. Completed vs. Dropped Students.
  - **Completion Rate %**: $\frac{\text{Completed Students}}{\text{Total Students}} \times 100$.
  - **Placement Rate %**: $\frac{\text{Placed Students}}{\text{Completed Students}} \times 100$.
  - **Dropout Rate %**: $\frac{\text{Dropped Students}}{\text{Total Students}} \times 100$.
- **Course Performance Comparison**: Multi-course comparison showing active students, attendance %, exam averages, and total fee collections.
- **Batch Capacity & Trainer Workload**: Visualizes seat utilization and student-to-trainer distribution across running batches.

---

### 10. Database Migration (Flyway V26)

- **File**: `backend/src/main/resources/db/migration/V26__phase20_advanced_features.sql`
- **Tables Enhanced**:
  - `batches`: added `max_capacity`, `trainer_user_id`.
  - `student_documents`: added `document_title`, `file_size`, `mime_type`, `version`, `status`.
- **New Tables**:
  - `student_notes`: internal staff notes.
  - `student_follow_ups`: operational follow-up tasks.
  - `certificates`: course completion certificates and override audits.
- **New Permissions**:
  - `CERTIFICATE_VIEW`, `CERTIFICATE_GENERATE`
  - `FOLLOW_UP_VIEW`, `FOLLOW_UP_MANAGE`
  - `STUDENT_IMPORT`

---

### 11. Security & Role Permissions Matrix

| Permission | SUPER_ADMIN | ADMIN | TRAINER | COUNSELLOR | ACCOUNTS | PLACEMENT | VIEWER |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `STUDENT_VIEW` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `STUDENT_IMPORT` | ✓ | ✓ | — | — | — | — | — |
| `FOLLOW_UP_VIEW` | ✓ | ✓ | ✓ | ✓ | — | — | — |
| `FOLLOW_UP_MANAGE` | ✓ | ✓ | — | ✓ | — | — | — |
| `CERTIFICATE_VIEW` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| `CERTIFICATE_GENERATE` | ✓ | ✓ | — | — | — | — | — |
| `DASHBOARD_VIEW` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
