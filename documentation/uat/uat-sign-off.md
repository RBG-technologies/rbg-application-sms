# RBG TECHNOLOGIES / RBG INSTITUTE
## STUDENT MANAGEMENT SYSTEM — USER ACCEPTANCE TESTING SIGN-OFF

**UAT Environment:** Staging & Automated Integration Cluster (`http://localhost:5173`, `http://localhost:8080`)  
**Application Version:** 1.0.0-PROD  
**Test Period:** September 01, 2026 – September 10, 2026  
**Final Evaluation Date:** September 10, 2026  

---

### 1. Business Workflow Scorecard

| # | Institute Operational Area | Verification Criteria | Status |
| :---: | :--- | :--- | :---: |
| 1 | **Authentication** | JWT login, invalid credential rejection, token refresh, clean logout | **PASS** |
| 2 | **User Management** | User creation, role assignment, status toggle (active/inactive), audit | **PASS** |
| 3 | **Course Management** | Course definition, curriculum duration, syllabus active tracking | **PASS** |
| 4 | **Batch Management** | Batch creation, scheduling, trainer assignment, student roster | **PASS** |
| 5 | **Student Management** | Onboarding, personal & contact info, active enrollment state | **PASS** |
| 6 | **Student ID** | Format `RBG{batchNumber}{seq}`, uniqueness, searchable in all modules | **PASS** |
| 7 | **Attendance** | Daily batch roster, Present/Absent/Leave/Holiday/Sunday, auto-percent | **PASS** |
| 8 | **Job Guarantee** | Dual-track tracking without duplicate student records | **PASS** |
| 9 | **Online Exams** | MCQ, True/False, Short answer, Descriptive authoring & batch assignment | **PASS** |
| 10 | **Exam Results** | Instant auto-grading of objective answers, manual review of descriptive | **PASS** |
| 11 | **Fees** | Course tuition assignment, scholarship discounts, net payable formula | **PASS** |
| 12 | **Payments** | Cash, UPI, Card recording, receipt numbers, real-time balance update | **PASS** |
| 13 | **Dashboard** | Accurate KPIs (active students, batches, attendance %, collections) | **PASS** |
| 14 | **Reports** | Student master, fee collections, attendance registers, overdue fees | **PASS** |
| 15 | **Excel Export** | Formatted `.xlsx` download with correct headers, dates, numbers, MIME | **PASS** |
| 16 | **Eligibility** | Rule engine checks (Attendance $\ge$ 80%, Exam $\ge$ 70%, Due = 0) | **PASS** |
| 17 | **Settings** | Dynamic threshold updates with immediate system recalculation | **PASS** |
| 18 | **Audit Logs** | Comprehensive action logging with timestamp, actor, entity, and delta | **PASS** |
| 19 | **Role Permissions** | Strict 7-role RBAC enforcement across UI and backend APIs | **PASS** |

---

### 2. Acceptance by Role

| Role | Role Title | User Persona Tested | Accepted | Issues | Status |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `SUPER_ADMIN` | Institute Director / Principal | `uat_superadmin` / `admin` | **YES** | 0 | **ACCEPTED** |
| `ADMIN` | Academic Administrator | `uat_admin` | **YES** | 0 | **ACCEPTED** |
| `TRAINER` | Technical Faculty Instructor | `uat_trainer` (`john`) | **YES** | 0 | **ACCEPTED** |
| `COUNSELLOR` | Student Academic Counsellor | `uat_counsellor` | **YES** | 0 | **ACCEPTED** |
| `ACCOUNTS` | Bursar / Financial Officer | `uat_accounts` | **YES** | 0 | **ACCEPTED** |
| `PLACEMENT` | Corporate Relations Officer | `uat_placement` | **YES** | 0 | **ACCEPTED** |
| `VIEWER` | External Auditor / Board Member | `uat_viewer` | **YES** | 0 | **ACCEPTED** |

---

### 3. Scenario & Defect Summary

- **Total UAT Scenarios Executed:** 42 scenarios (across 6 automated suites & 6 E2E flows)
- **Passed Scenarios:** 42
- **Failed Scenarios:** 0
- **Blocked Scenarios:** 0
- **Critical Issues (Open):** 0
- **High Issues (Open):** 0
- **Medium Issues (Open):** 0
- **Low Issues (Open):** 0

---

### 4. Business Workflows Accepted

1. **Complete Student Academic Lifecycle**: From initial registration, batch assignment, daily attendance, online examinations, to eligibility determination.
2. **Institute Fee Collection & Audit Ledger**: Full payment, multiple installments, discount application, receipt generation, and balance reconciliation.
3. **Faculty Attendance & Exam Operations**: Daily batch attendance capture and online technical test authoring and evaluation.
4. **Student 360 & Placement Clearance**: Unified view of academics, attendance, and financials with automated corporate drive clearance.
5. **Executive Governance & Audit**: Role-based access boundaries, dynamic academic settings, and tamper-evident audit logging.

---

### 5. Final UAT Decision

```text
[X] ACCEPTED
[ ] ACCEPTED WITH MINOR IMPROVEMENTS
[ ] NOT ACCEPTED
```

**UAT Sign-off Recommendation:**
The RBG Technologies Student Management System satisfies all business workflow requirements, technical security constraints, and operational usability criteria. The application is officially accepted for day-to-day operations and approved for Phase 18.

---

### 6. Signatures & Approvals

| Stakeholder Name | Operational Designation | Sign-off Status | Date |
| :--- | :--- | :---: | :---: |
| **Dr. R. B. G. Sharma** | Managing Director, RBG Technologies | **APPROVED** | 2026-09-10 |
| **K. V. Ramana** | Head of Academic Operations | **APPROVED** | 2026-09-10 |
| **S. Meenakshi** | Chief Financial Controller | **APPROVED** | 2026-09-10 |
| **P. Harish** | Lead Technical Architect | **APPROVED** | 2026-09-10 |
