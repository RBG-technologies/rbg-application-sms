# RBG Technologies / RBG Institute Student Management System
## Official Administrator & User Operations Guide (v1.0.0)

**Document Version**: `1.0.0`  
**Classification**: `Operational Reference / User Manual`  
**System**: `RBG Technologies Student Management System`

---

### 1. Introduction & Access
The RBG Technologies Student Management System is an enterprise platform managing the entire academic, administrative, and financial lifecycle of students.

#### Login & Authentication
1. Navigate to the application URL in a supported web browser (Chrome, Edge, Firefox, Safari).
2. Enter your assigned **Username** and **Password**.
3. Click **Sign In**.
4. Upon successful authentication, your role permissions are verified, and you are directed to the primary **Executive Dashboard**.
> [!NOTE]
> For security, accounts are temporarily locked for 15 minutes after 5 consecutive failed login attempts. Contact a Super Administrator if your account is locked.

---

### 2. User & Access Management (Super Admin & Admin)
Admins control identity, role assignment, and access privileges.

1. Navigate to **Administration > Users** in the main navigation drawer.
2. **Create New User**:
   - Click **Add User**.
   - Provide Full Name, Username, Email, Phone, and temporary Password.
   - Select the user's primary Role (`SUPER_ADMIN`, `ADMIN`, `TRAINER`, `COUNSELLOR`, `ACCOUNTS`, `PLACEMENT`, `VIEWER`).
   - Click **Save**.
3. **Deactivate User**:
   - Toggle the active switch on the user row. Inactive users are immediately barred from authenticating.
4. **Roles & Permissions Matrix**:
   - Navigate to **Administration > Roles & Permissions** to inspect granular permissions assigned to each role.

---

### 3. Course & Batch Management
Courses and batches form the academic backbone of the institute.

#### Creating Courses
1. Navigate to **Academics > Courses**.
2. Click **Create Course**.
3. Enter Course Code (e.g., `FS-JAVA`), Course Name (e.g., `Full Stack Java Development`), Duration (in weeks/months), and standard Base Fee.
4. Toggle active status and click **Save**.

#### Creating Batches
1. Navigate to **Academics > Batches**.
2. Click **Create Batch**.
3. Select the Course, assign an integer **Batch Number** (e.g., `76`), select the Lead Trainer, and set Start Date and End Date.
4. Set status to `UPCOMING` or `ACTIVE`.
> [!IMPORTANT]
> The **Batch Number** directly forms the sequence prefix for all students admitted into that batch (e.g., Batch `76` generates Student IDs starting with `RBG76xxxx`).

---

### 4. Student Enrollment & Lifecycle

#### Admitting a New Student
1. Navigate to **Students > Admissions**.
2. Click **Enroll Student**.
3. Complete the enrollment form:
   - **Personal Info**: Full Name, Email, Phone Number, Date of Birth, Gender.
   - **Academics**: Highest Qualification, College Name, Passing Year, Stream/Branch.
   - **Enrollment**: Assigned Course and Assigned Batch.
   - **Job Guarantee Option**: Check if enrolling in the Job Guarantee Program.
4. Click **Submit Enrollment**.

#### Deterministic Student ID Generation
The backend automatically mints a permanent, immutable Student ID conforming to the institute standard:
$$\text{Student ID} = \mathbf{RBG} + \text{[Batch Number]} + \text{[4-Digit Sequence]}$$
*Example*: For Batch `76`, sequentially admitted students receive:
- Student 1: `RBG760001`
- Student 2: `RBG760002`
- Student 3: `RBG760003`

> [!NOTE]
> Student IDs are generated using synchronized database sequence locking, guaranteeing uniqueness and preventing race conditions or gaps even during simultaneous bulk enrollments. Changing a student's batch at a later time will **never** alter their established Student ID.

#### Student 360 View
Click on any student in the directory to view the **Student 360 Profile**:
- Personal and contact information.
- Enrolled courses and Job Guarantee status.
- Attendance summary with real-time percentage badge.
- Exam scores, attempt histories, and grade distributions.
- Fee schedule, paid receipts, and outstanding balances.
- Uploaded compliance documents (Aadhaar, Degree Certificate, Resume).
- Consolidated chronological timeline of all student milestones.

---

### 5. Attendance Operations
Attendance drives eligibility and placement certification.

1. Navigate to **Academics > Attendance**.
2. Select Batch and Session Date.
3. The student roster appears with status options: `PRESENT`, `ABSENT`, or `LEAVE`.
4. Click **Save Attendance**.
5. **Institute Attendance Formula**:
   $$\text{Attendance \%} = \frac{\text{Present Days}}{\text{Present Days} + \text{Absent Days}} \times 100$$
   - Approved `LEAVE` days and official institute holidays are explicitly **excluded** from the denominator.
   - Low attendance alerts automatically highlight students below the 75% threshold.

---

### 6. Job Guarantee (JG) Program Management
The Job Guarantee track operates as an elite academic program attached to a student's existing record without creating duplicate student entities.

1. Open the student's profile and navigate to the **Job Guarantee** tab.
2. Click **Enroll in Job Guarantee**.
3. Select the JG curriculum, review JG fee additions, and confirm.
4. JG attendance and mock exams are logged under dedicated JG categories to ensure clean audit separation while maintaining a single student record.

---

### 7. Examination Management
Manage the examination lifecycle from question authoring to result publication.

1. **Question Bank**:
   - Navigate to **Examinations > Question Bank**.
   - Create single/multi-choice questions, categorize by topic/technology, set difficulty level, and enter explanations.
2. **Create Exam**:
   - Navigate to **Examinations > Exam Schedule**.
   - Click **Create Exam**. Enter title, duration in minutes, pass percentage, and select target batches.
   - Add questions from the question bank or configure random selection.
   - Set status to `PUBLISHED`.
3. **Evaluation & Results**:
   - Online MCQ attempts are evaluated instantly upon student submission.
   - Click **View Submissions** to review student scores, analyze question accuracy distributions, and release official scores.

---

### 8. Fees, Payments & Receipts (Accounts)
Precision financial management using exact monetary arithmetic (`BigDecimal`).

1. **Configure Student Fees**:
   - Navigate to **Finance > Student Fees**.
   - Fee structures are assigned automatically during enrollment based on course base fees.
   - Authorized accounts officers can apply scholarship discounts with documented reason codes.
2. **Record Payment**:
   - Click **Collect Payment**.
   - Enter Amount, Payment Date, Payment Mode (`CASH`, `UPI`, `BANK_TRANSFER`, `CARD`, `CHEQUE`), and Transaction/Reference ID.
   - System recalculates Remaining Balance and updates status (`PAID`, `PARTIAL`, `OVERDUE`).
3. **Receipt Generation**:
   - System immediately generates an official receipt with a unique receipt number (`REC-YYYYMMDD-XXXX`).
   - Click **Print / Download PDF** to supply the student with an official receipt.

---

### 9. Certificate Eligibility Engine
Automated, multi-criteria validation ensures only qualified students are issued credentials.

1. Navigate to **Academic > Certificate Eligibility**.
2. Select Batch to view eligibility status for all enrolled students.
3. **Eligibility Rule Criteria**:
   - $\ge 75\%$ aggregate attendance.
   - $\ge 70\%$ aggregate exam score.
   - Zero outstanding financial balance.
   - For Job Guarantee certificates: Active JG status with all mandatory modules completed.
4. **Authorized Administrative Override**:
   - If an exceptional student warrants certification despite an attendance anomaly (e.g., documented medical leave), a Super Administrator can invoke **Override Eligibility**.
   - An override requires a mandatory justification text and is permanently logged in the immutable audit trail.

---

### 10. Reports & Excel Data Export
Export real-world data with guaranteed formula injection protection.

1. Navigate to **Reports & Analytics**.
2. Select report category:
   - **Student Master Directory**
   - **Batch Performance & Attendance Matrix**
   - **Fee Collection & Outstanding Aging Report**
   - **Exam Results & Performance Roster**
   - **Eligibility & Placement Roster**
3. Apply filters (Batch, Date Range, Status).
4. Click **Export to Excel (.xlsx)**.
   - The export engine automatically sanitizes formula trigger characters (`=`, `+`, `-`, `@`) with safe prefixes, ensuring spreadsheets open securely without CSV injection vulnerabilities.

---

### 11. System Settings & Audit Logs

1. **System Settings** (**Administration > Settings**):
   - Configure institute parameters: Default Attendance Threshold (75%), Exam Passing Score (70%), Institute Address, Contact Email, Currency Symbol (`₹`).
   - Changes invalidate in-memory caches instantly.
2. **Compliance Audit Logs** (**Administration > Audit Trail**):
   - Displays an immutable, tamper-resistant log of all system mutations.
   - Filter by Actor, Entity Name (`Student`, `Payment`, `Exam`, `Setting`), Action (`CREATE`, `UPDATE`, `DELETE`), or Date Range.
