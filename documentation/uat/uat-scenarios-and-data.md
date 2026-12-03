# RBG Technologies / RBG Institute Student Management System
## Phase 17 — Controlled UAT Test Scenarios & Data Matrix

**Document Version:** 1.0.0  
**Environment:** Staging / UAT  
**Verification Method:** Automated Suite (`UserAcceptanceTestingWorkflowTest`) & E2E Flow  

---

### 1. Controlled UAT Reference Data

All test entities are clearly identified to prevent confusion with genuine institute records.

#### 1.1 Courses
| Course Code | Course Name | Duration | Description |
| :--- | :--- | :--- | :--- |
| `UAT-FS-JAVA` | Full Stack Java Development | 6 Months | Core Java, Spring Boot, React, MySQL, Docker, Microservices |
| `UAT-DATA-AI` | Data Science & Artificial Intelligence | 6 Months | Python, Statistics, Machine Learning, Deep Learning, PowerBI |

#### 1.2 Batches
| Batch Number | Batch Name | Course | Trainer | Timing | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `76` | Batch 76 - Java Morning Stars | Full Stack Java | Trainer John Doe | 09:00 - 11:00 AM | Active |
| `77` | Batch 77 - AI Weekend Titans | Data Science & AI | Trainer Jane Smith | 10:00 - 02:00 PM | Active |

---

### 2. Student Personas & Lifecycle Matrix

| Student ID | Student Name | Batch | Program Type | Job Guarantee | Target Test Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `RBG760001` | **UAT Student 001 (Aarav Sharma)** | Batch 76 | Standard | Enrolled (Yes) | Model Student: 100% Attendance, 85% Exam, Paid in Full $\to$ **ELIGIBLE** |
| `RBG760002` | **UAT Student 002 (Bhavna Patel)** | Batch 76 | Standard | Not Enrolled (No) | Attendance Flaw: 50% Attendance, Passed Exam, Paid in Full $\to$ **NOT ELIGIBLE** |
| `RBG760003` | **UAT Student 003 (Chetan Kumar)** | Batch 76 | Standard | Enrolled (Yes) | Academic Flaw: 90% Attendance, 40% Exam Fail, Paid in Full $\to$ **NOT ELIGIBLE** |
| `RBG770001` | **UAT Student 004 (Divya Reddy)** | Batch 77 | Standard | Enrolled (Yes) | Financial Flaw: 95% Attendance, 90% Exam, ₹30,000 Due $\to$ **NOT ELIGIBLE** |
| `RBG770002` | **UAT Student 005 (Eshan Verma)** | Batch 77 | Standard | Not Enrolled (No) | Job Guarantee Context Check: Normal Course OK, JG Context $\to$ **NOT ELIGIBLE** |

---

### 3. Attendance Business Scenarios

Daily batch sessions were recorded reflecting realistic academic schedules:

| Date | Student | Status | Category / Remarks |
| :--- | :--- | :--- | :--- |
| 2026-09-01 (Mon) | Aarav Sharma | `PRESENT` | Classroom Lecture |
| 2026-09-01 (Mon) | Bhavna Patel | `ABSENT` | Unexcused absence |
| 2026-09-02 (Tue) | All Batch 76 | `PRESENT` | Lab Practice Session |
| 2026-09-03 (Wed) | Bhavna Patel | `LEAVE` | Prior sick leave approved |
| 2026-09-06 (Sun) | All Batches | `SUNDAY` | Institute Holiday (Not counted as negative attendance) |
| 2026-09-07 (Mon) | All Batches | `HOLIDAY` | Public Festival Holiday |

**Attendance Calculations Verified:**
- Aarav Sharma: $10 / 10 = 100.0\%$
- Bhavna Patel: $5 / 10 = 50.0\%$ (Below $80.0\%$ threshold)
- Result: System accurately computes ratios excluding non-class days.

---

### 4. Online Exam Engine Scenarios

#### 4.1 Question Bank Composition
- **MCQ 1**: "Which collection class is thread-safe in Java?" $\to$ Option: `ConcurrentHashMap` (Weight: 2 marks)
- **MCQ 2**: "What is the default isolation level in MySQL?" $\to$ Option: `REPEATABLE_READ` (Weight: 2 marks)
- **True/False**: "Interfaces can contain default methods in Java 8+." $\to$ Answer: `True` (Weight: 1 mark)
- **Short Answer**: "Define ACID properties in relational databases." (Weight: 5 marks)
- **Descriptive**: "Design a high-level circuit breaker pattern using Resilience4j." (Weight: 10 marks)

#### 4.2 Exam Execution & Evaluation
- **Batch Assigned**: Batch 76
- **Total Marks**: 50 | **Passing Score**: 35 (70%)
- **Test Results**:
  - Aarav Sharma scored 42.5/50 ($85\%$) $\to$ **PASS**
  - Chetan Kumar scored 20.0/50 ($40\%$) $\to$ **FAIL**

---

### 5. Fee & Payment Collection Scenarios

Institute accounting rules require net payable = original fee $-$ discount.

#### Scenario A: Full Upfront Payment
- **Student**: Aarav Sharma (`RBG760001`)
- **Course Base Fee**: ₹50,000 | **Discount**: ₹0 | **Final Payable**: ₹50,000
- **Payment**: ₹50,000 (UPI / Bank Transfer)
- **Balance Outstanding**: **₹0.00**
- **Status**: `PAID` | **Receipt**: `RCP-UAT-001`

#### Scenario B: Two Installments
- **Student**: Chetan Kumar (`RBG760003`)
- **Course Base Fee**: ₹50,000 | **Discount**: ₹0 | **Final Payable**: ₹50,000
- **Installment 1**: ₹25,000 | **Balance Remaining**: ₹25,000 (`PARTIALLY_PAID`)
- **Installment 2**: ₹25,000 | **Balance Remaining**: ₹0.00 (`PAID`)
- **Receipts**: `RCP-UAT-002`, `RCP-UAT-003`

#### Scenario C: Scholarship Discount + Installments
- **Student**: Bhavna Patel (`RBG760002`)
- **Course Base Fee**: ₹50,000 | **Merit Discount**: ₹10,000 | **Final Payable**: ₹40,000
- **Installment 1**: ₹40,000
- **Balance Outstanding**: **₹0.00**
- **Status**: `PAID` | **Receipt**: `RCP-UAT-004`

#### Scenario D: Outstanding Dues / Overdue Balance
- **Student**: Divya Reddy (`RBG770001`)
- **Course Base Fee**: ₹50,000 | **Discount**: ₹0 | **Final Payable**: ₹50,000
- **Installment 1**: ₹20,000
- **Balance Outstanding**: **₹30,000.00**
- **Status**: `PARTIALLY_PAID` | **Receipt**: `RCP-UAT-005`
- **Result**: Placement eligibility blocked due to pending fees.

---

### 6. Eligibility Verification Matrix

Verified with System Settings:
- `attendance_threshold` = `80.0%`
- `exam_threshold` = `70.0%`

| Student Name | Attendance Ratio | Exam Percentage | Balance Due | Job Guarantee | Context: GENERAL | Context: JOB_GUARANTEE | Business Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Aarav Sharma** | 100% ($\ge 80$) | 85% ($\ge 70$) | ₹0.00 | Yes | **ELIGIBLE** | **ELIGIBLE** | Cleared for drive interviews |
| **Bhavna Patel** | 50% ($< 80$) | 75% ($\ge 70$) | ₹0.00 | No | **NOT ELIGIBLE** | **NOT ELIGIBLE** | Blocked: Low attendance |
| **Chetan Kumar** | 90% ($\ge 80$) | 40% ($< 70$) | ₹0.00 | Yes | **NOT ELIGIBLE** | **NOT ELIGIBLE** | Blocked: Exam failure |
| **Divya Reddy** | 95% ($\ge 80$) | 90% ($\ge 70$) | ₹30,000 | Yes | **NOT ELIGIBLE** | **NOT ELIGIBLE** | Blocked: Unpaid fee dues |
| **Eshan Verma** | 90% ($\ge 80$) | 80% ($\ge 70$) | ₹0.00 | No | **ELIGIBLE** | **NOT ELIGIBLE** | Cleared for General; Blocked for JG |

---

### 7. Reporting & Excel Export Validation

The following reports were queried and exported to `.xlsx` format:
1. **Student Master Report**: 5 records exported. Headers: `Student ID`, `Full Name`, `Email`, `Phone`, `Course`, `Batch`, `Status`.
2. **Fee Summary Report**: Verified summary row calculations (`Total Fee`, `Total Paid`, `Outstanding`).
3. **Attendance Register**: Daily and monthly percentage breakdowns.
4. **Excel File Format Integrity**: Verified valid ZIP container (standard Office OpenXML format), header rows, correct numeric column data types.
