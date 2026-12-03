# RBG Technologies / RBG Institute Student Management System
## Staff Role-Based Workflow Guides (v1.0.0)

This document details day-to-day operational procedures tailored for specific staff roles within the institute:
1. [Trainer Guide](#1-trainer-operational-guide)
2. [Accounts Officer Guide](#2-accounts-officer-guide)
3. [Counsellor Guide](#3-counsellor-guide)
4. [Placement Officer Guide](#4-placement-officer-guide)

---

## 1. Trainer Operational Guide

### 1.1 Login & Dashboard
- Log in with your trainer credentials.
- The **Trainer Dashboard** displays your assigned active batches, scheduled classes for today, upcoming exams, and low-attendance alerts.

### 1.2 Daily Attendance Marking
1. Go to **Academics > Attendance**.
2. Select your batch and the current date.
3. Mark each student as:
   - `PRESENT`: Attended live session.
   - `ABSENT`: Did not attend without prior leave approval.
   - `LEAVE`: Approved academic/medical leave (does not count against attendance percentage).
4. Click **Submit Attendance**.
5. Use the **Attendance Matrix** tab to identify students dropping below the 75% institute threshold.

### 1.3 Online Exams & Assessments
1. **Authoring Questions**:
   - Go to **Examinations > Question Bank**.
   - Click **Add Question**. Specify Topic, Difficulty (`EASY`, `MEDIUM`, `HARD`), Question Text, Code Snippets (if applicable), and multiple choice options with correct answer indicators.
2. **Scheduling Exams**:
   - Go to **Examinations > Exam Management**.
   - Create a new exam, attach questions, configure timer (e.g., 60 minutes), and assign to your batch.
   - Click **Publish Exam** to make it accessible to students during the testing window.
3. **Evaluating Results**:
   - MCQ responses are graded instantly.
   - Review batch analytics to identify topics where students scored low and plan revision sessions.

---

## 2. Accounts Officer Guide

### 2.1 Fee Assignment & Adjustments
1. Navigate to **Finance > Fee Management**.
2. Select student to review assigned course fee structure.
3. **Applying Scholarships / Discounts**:
   - Click **Edit Fee Structure**.
   - Enter authorized discount amount and mandatory authorization reason code.
   - Click **Save**. The final payable amount recalculates automatically.

### 2.2 Payment Entry & Receipts
1. Click **Record Payment**.
2. Enter:
   - Amount Received (must be $\le$ Remaining Balance).
   - Payment Mode: `CASH`, `UPI`, `BANK_TRANSFER`, `CARD`, `CHEQUE`.
   - Transaction / UTR / Cheque Reference Number.
   - Payment Date.
3. Click **Confirm Payment**.
4. The system updates the student's payment balance and generates a unique receipt (`REC-YYYYMMDD-XXXX`).
5. Click **Download / Print Receipt** to generate the official branded PDF receipt for the student.

### 2.3 Managing Overdue & Outstanding Fees
1. Navigate to **Finance > Overdue Reports**.
2. Filter by batch, overdue threshold (> 15 days, > 30 days), and balance amount.
3. Export the aging report to Excel to coordinate follow-ups with administrative counsellors.

> [!CAUTION]
> Direct deletion of payments or receipts is prohibited to maintain complete financial audit integrity. Corrections require formal credit adjustments or audited managerial overrides.

---

## 3. Counsellor Guide

### 3.1 Student Directory & Profile Search
1. Navigate to **Students > Directory**.
2. Use the omni-search bar to locate students by Name, Student Code (`RBG760001`), Phone, or Email.
3. Open the **Student 360 View** for a 360-degree perspective:
   - Enrolled courses and batch details.
   - Real-time attendance percentage and recent absence trends.
   - Exam grades and performance history.
   - Payment statuses and fee balance.
   - Document upload status (Aadhaar, Degree Certificate, Resume).

### 3.2 Student Follow-Ups & Counselling Notes
1. Open the student's profile and click the **Follow-Ups** tab.
2. Click **Log Interaction**.
3. Select Interaction Type (`PHONE_CALL`, `IN_PERSON`, `EMAIL`, `PARENT_MEETING`).
4. Record discussion points, student concerns (e.g., academic difficulties, attendance issues, fee installments), and agreed action items.
5. Set a **Next Follow-Up Date** to automatically receive reminders on your counsellor dashboard.

---

## 4. Placement Officer Guide

### 4.1 Certificate & Placement Eligibility Roster
1. Navigate to **Placement > Eligibility Roster**.
2. Filter by Course, Batch, or Job Guarantee status.
3. The roster displays only students who have met all strict institute criteria:
   - $\ge 75\%$ aggregate attendance.
   - $\ge 70\%$ aggregate exam performance.
   - Fully cleared fee obligations.
   - Completed resume verification.
4. Export eligible student rosters to Excel for distribution to hiring corporate partners.

### 4.2 Job Guarantee Student Tracking
1. Navigate to **Academics > Job Guarantee**.
2. Filter for active Job Guarantee enrollments.
3. Monitor interview readiness milestones, mock technical exam results, and resume uploads.
4. Update student placement status to `INTERVIEW_SCHEDULED`, `OFFERED`, or `PLACED` with company name and CTC details upon successful placement.
