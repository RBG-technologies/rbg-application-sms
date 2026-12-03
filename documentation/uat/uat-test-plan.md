# RBG Technologies / RBG Institute Student Management System
## Phase 17 — User Acceptance Testing (UAT) Test Plan

**Document Version:** 1.0.0  
**Target Environment:** Staging / Controlled UAT (`http://localhost:5173`, `http://localhost:8080`)  
**Status:** Executed & Accepted  
**Sign-off Date:** September 10, 2026  

---

### 1. Purpose & Objective

The objective of Phase 17 is to perform real-world **User Acceptance Testing (UAT)** to determine whether the system is genuinely usable for the daily operations of RBG Technologies.

Unlike Phase 13 (Technical Testing), this phase validates:
$$\text{Technical Correctness} + \text{Business Workflow Correctness} + \text{User Experience} + \text{Institute Process Compatibility} = \text{UAT ACCEPTANCE}$$

Testing is conducted strictly from the perspective of institute administrative staff, trainers, counsellors, accounts officers, placement coordinators, and executive viewers.

---

### 2. User Roles & Permission Model Tested

All 7 institute roles were tested against their implemented RBAC authorization matrices:

| Role | Operational Scope in Institute | Key Modules Tested |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Executive oversight & system configuration | Full dashboard, User provisioning, Threshold settings, Audit logs |
| `ADMIN` | Daily academic & administrative management | Courses, Batches, Students, Enrollments, Attendance, Exams, Reports |
| `TRAINER` | Classroom instruction & examination | Batch attendance marking, Question bank, Exam publishing, Result review |
| `COUNSELLOR` | Student advising & career tracking | Student 360 lookup, Batch tracking, Job guarantee status check |
| `ACCOUNTS` | Tuition billing & revenue collection | Fee setup, Installment receipts, Outstanding dues tracking, Collections report |
| `PLACEMENT` | Career placement & corporate drives | Eligibility clearance audit (Attendance $\ge$ 80%, Exams $\ge$ 70%, Dues = 0) |
| `VIEWER` | Auditor / read-only staff | Read-only access to records and reports; all mutations blocked (403) |

---

### 3. Testing Environments & Safety Rules

1. **Production Data Isolation**:
   - Live production records are never modified, deleted, or mixed with test data.
   - Dedicated UAT data tags (`UAT-` prefix) are applied across all test records (`UAT Student 001`, `UAT Batch 76`, etc.).
2. **Financial Records Integrity**:
   - Financial ledger entries generated during UAT are segregated and tagged with explicit `UAT` reference numbers.
   - No real financial accounts or live transaction gateways are compromised.
3. **Dedicated UAT Credentials**:
   - Testing utilizes dedicated role test accounts (`uat_admin`, `uat_trainer`, `uat_counsellor`, `uat_accounts`, `uat_placement`, `uat_viewer`) rather than personal root credentials.

---

### 4. UAT Scope & Workflows Covered

The UAT verification encompasses 19 core institute operational areas:
1. **Authentication & Session Security**: Role-based routing, invalid credential handling, logout, 403 authorization.
2. **User Management**: Creation, credential reset, role assignment, deactivation, reactivation.
3. **Course Management**: Course definitions, syllabus duration, active status toggles.
4. **Batch Management**: Batch code scheduling, trainer assignment, capacity, batch dates.
5. **Student Management & Student 360**: Onboarding, demographic capture, contact records, 360 unified view.
6. **Student ID Business Validation**: Automated format validation (`RBG{batchNumber}{sequentialId}`), uniqueness, searchability.
7. **Attendance Business Validation**: Daily batch rosters, Present/Absent/Leave/Holiday/Sunday marking, percentage calculations.
8. **Job Guarantee Program Tracking**: Dual-track tracking without record duplication; Job Guarantee flag and dedicated program attendance.
9. **Online Exam Engine**: Question bank authoring (MCQ, True/False, Short Answer, Descriptive), batch scheduling, publishing.
10. **Student Exam Taking & Results**: Exam launch, auto-save, resume, submission, instant evaluation, descriptive grading.
11. **Fee Structures**: Fee assignment, discounts, scholarship waivers, net payable computation.
12. **Payment Collection & Receipts**: Cash, UPI, Card, Net Banking payments; receipt number generation; balance updates.
13. **Eligibility Engine**: Multi-criteria evaluation (Attendance threshold, Exam score threshold, Fee clearance, Job Guarantee status).
14. **Institute Operational Dashboard**: High-level KPIs (active students, active batches, attendance %, fees collected, outstanding dues).
15. **Reporting Module**: Student master, Batch strength, Attendance registers, Fee collections, Outstanding balances.
16. **Excel Export Validation**: Formatted `.xlsx` workbooks with headers, dates, currency formats, and data integrity.
17. **System Configuration & Thresholds**: Dynamic parameter updates (`attendance_threshold`, `exam_threshold`) with immediate rule enforcement.
18. **Audit Trail & Governance**: System activity logging with user identity, action, entity type, and timestamp.
19. **Mobile & Screen Responsiveness**: High-density tables, modal workflows, filter sidebars on standard and compact viewports.

---

### 5. Acceptance Criteria

A business workflow is accepted **only** when:
- Staff can execute the task without engineering or technical assistance.
- All calculations (financial balances, attendance %, exam scores, eligibility flags) are mathematically accurate.
- Role permissions are enforced both in UI controls and at API controller endpoints.
- Error alerts and success notifications provide actionable, clear explanations.
- The process is repeatable and does not degrade system state.
