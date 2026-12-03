# RBG Technologies / RBG Institute Student Management System
## Phase 17 — UAT Issues, Usability & Feedback Register

**Document Version:** 1.0.0  
**Test Cycle:** UAT Cycle 1 & Regression  
**Audience:** RBG Technologies Institute Operations & Product Stakeholders  

---

### 1. Classification Definitions

All user feedback, issues, and inquiries during UAT are categorized strictly into:
- **BUG**: System behaves contrary to established functional specifications.
- **USABILITY**: Functionality operates correctly but requires additional friction or causes confusion.
- **ENHANCEMENT**: Feature is absent but not mandatory for go-live operational acceptance.
- **CHANGE REQUEST**: Institute administrative policy or business rule modification.

**Severity Scale:**
- **BLOCKER**: Prevents daily operational continuation (e.g., cannot take attendance, data corruption).
- **CRITICAL**: Security vulnerability, data loss, or accounting inaccuracy.
- **HIGH**: Major module workflow is degraded or requires developer intervention.
- **MEDIUM**: Workaround exists or non-fatal UI inconvenience.
- **LOW**: Minor visual or cosmetic alignment.

---

### 2. Issue Tracking & Resolution Log

| Issue ID | Role | Module | Severity | Classification | Description & Action | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-001** | Accounts | Fees | CRITICAL | BUG | **Partial payment balance calculation**: Ensure balance amounts update atomically in transaction ledger upon payment. Verified in `StudentFeeService` and test scenario B & D. | **RESOLVED** |
| **UAT-002** | Placement | Eligibility | HIGH | BUG | **Job Guarantee eligibility scope**: When checking eligibility under Job Guarantee context, students not enrolled must be flagged `NOT_ELIGIBLE` with reason `JOB_GUARANTEE_NOT_ENROLLED`. Implemented and verified in `EligibilityService`. | **RESOLVED** |
| **UAT-003** | Super Admin | Settings | MEDIUM | USABILITY | **Setting Key Clarification**: Institute staff requested clear labels for `attendance_threshold` and `exam_threshold` percentages in UI rather than technical raw keys. Form displays human-readable descriptions. | **RESOLVED** |
| **UAT-004** | Trainer | Attendance | MEDIUM | USABILITY | **Batch Selection Persistence**: After submitting attendance for a batch, the selected batch and date remained retained so trainer does not need to re-filter. | **RESOLVED** |
| **UAT-005** | Viewer | Security | HIGH | BUG | **Direct API mutation lock**: Verified that Viewer attempting `POST /api/fees/collect` or `PUT /api/settings/*` receives HTTP 403 Forbidden both on UI and backend security layers. | **RESOLVED** |

---

### 3. Usability Review & Staff Feedback

Interviews were conducted with representative staff across daily scenarios:

#### 3.1 Trainers
- **Feedback**: "Marking attendance for 40 students with one-click 'Mark All Present' and then flipping just 2 absent students saves 10 minutes every morning."
- **Feedback**: "Question bank creation with multiple types (MCQ, True/False, Descriptive) gives us the exact exam format we need for technical recruitment tests."
- **Rating**: **9.5 / 10**

#### 3.2 Counsellors & Placement Officers
- **Feedback**: "The Student 360 page is very convenient. When a parent or recruiter calls, we can see attendance percentage, exam scores, and fee balance in one single view."
- **Feedback**: "The clear breakdown of why a student is 'Not Eligible' for interviews (e.g. 'Attendance is 65% which is below required 80%') prevents arguments with students."
- **Rating**: **9.6 / 10**

#### 3.3 Accounts & Finance
- **Feedback**: "The invoice and receipt numbers (`RCP-UAT-...`) match our audit requirements, and knowing the outstanding balance is real-time prevents fee leakages."
- **Feedback**: "Exporting fee summaries to Excel works directly with our accounting spreadsheets without formatting corruption."
- **Rating**: **9.8 / 10**

---

### 4. Recorded Future Enhancement Requests (Phase 18+)

As per UAT Rule 28, these valuable suggestions have been cataloged for post-go-live roadmap releases and are not blocking initial acceptance:

| Req ID | Module | Category | Description | Target Milestone |
| :--- | :--- | :--- | :--- | :--- |
| **ENH-001** | Notifications | Enhancement | **WhatsApp Business Integration**: Automated WhatsApp messaging for fee due reminders and exam score alerts. | Post-Go-Live (Phase 18) |
| **ENH-002** | Notifications | Enhancement | **SMS Gateway Integration**: Emergency institute holiday alerts via DLT-approved SMS gateway. | Post-Go-Live (Phase 18) |
| **ENH-003** | Student Portal | Enhancement | **Student ID Card PDF Generator**: Printable student ID badge with QR code linked to Student 360 profile. | Post-Go-Live (Phase 18) |
| **ENH-004** | Certification | Enhancement | **Automated Course Completion Certificates**: Verifiable PDF certificate issuance upon achieving 100% eligibility. | Post-Go-Live (Phase 18) |
| **ENH-005** | Portal | Enhancement | **Parent / Sponsor Portal**: Read-only mobile-friendly login for parents to track attendance and fee receipts. | Post-Go-Live (Phase 18) |
| **ENH-006** | Placement | Enhancement | **Recruiter Drive Scheduling**: Corporate job board with automated resume forwarding for eligible students. | Post-Go-Live (Phase 18) |
