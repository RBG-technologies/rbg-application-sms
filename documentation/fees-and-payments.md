# RBG Technologies — Fees & Payments Management Module (Phase 8)

## 1. Overview & Business Objectives
The Fees and Payments module is designed for institutional financial tracking within the RBG Technologies Student Management System. It tracks the complete financial lifecycle of students, providing authoritative answers to:
1. **How much should this student pay?** (Original fee − Discount = Final Payable amount)
2. **How much has the student paid?** (Sum of verified payments)
3. **How much is outstanding?** (Final Payable − Total Paid)
4. **When were payments made & what was each payment for?** (Complete chronological audit trail with payment methods and remarks)
5. **Was a discount applied?** (Original fee, discount amount, and final fee stored immutably)
6. **Is the student fully paid / partially paid / overdue / unpaid?** (Auto-computed fee and installment statuses)
7. **What is the next installment due?** (Multi-installment schedule tracking with balance and due dates)
8. **Can we generate an official printable payment receipt?** (Thread-safe, unique receipt numbering `RBG-PAY-XXXXXX` with full institutional branding and browser-native printing)

---

## 2. Business Rules & Financial Model

### A. Independent Fee Structures (Main Course vs. Job Guarantee)
- A student is enrolled in a **Main Course** (e.g. QA Automation) and optionally enrolled in the **Job Guarantee Program**.
- These fees are financially and operationally distinguishable:
  - `COURSE_FEE`: Associated with the student's primary training course and batch.
  - `JOB_GUARANTEE_FEE`: Associated with the Job Guarantee program.
  - `OTHER_FEE`: Certification exams, custom modules, or study materials.
- Job Guarantee fees do **not** overwrite or alter the student's main course fee. Payments are credited against the specific fee selected.

### B. Accurate Money Calculations (BigDecimal)
- All monetary amounts in Java are handled strictly with `java.math.BigDecimal` (scale 2, `RoundingMode.HALF_UP`).
- In MySQL, amounts are stored as `DECIMAL(10, 2)` to eliminate floating-point precision errors.

### C. Discounts & Final Payable
- `final_amount = max(0, original_amount - discount_amount)`
- Validation rule: `discount_amount <= original_amount` and `discount_amount >= 0`. Final fee can never become negative.

### D. Installments Schedule
- Authorized users can define multiple installments (e.g., 2, 3, or 4 parts).
- Validation rule: The sum of installment amounts must strictly equal the final fee:
  $$\sum \text{Installment Amounts} = \text{Final Fee}$$
- Each installment tracks:
  - `installment_number`, `due_date`, `amount`, `paid_amount`, `balance`, `status` (`PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`).
- When a payment is recorded against a fee, it automatically cascades through the installment schedule chronologically, marking installments `PARTIALLY_PAID` or `PAID`.

### E. Overpayment Protection
- Overpayment is strictly forbidden:
  $$\text{Payment Amount} \le \text{Outstanding Fee Balance}$$
- Any attempt to pay more than the outstanding balance triggers a `400 Bad Request` with message *"Payment amount cannot exceed outstanding balance"*.

### F. Unique Transaction-Safe Receipt Numbers
- Format: `RBG-PAY-000001`, `RBG-PAY-000002`, etc.
- Guaranteed unique and transaction-safe via atomic database sequence tracking (`payment_receipt_sequences`).

### G. Non-Destructive Payment Reversal / Void
- Financial records are **never permanently deleted**.
- Erroneous entries can be voided via `POST /api/payments/{id}/void` with a mandatory reason.
- Status changes to `VOIDED`, and the fee's paid amount, balance, status, and installment states are automatically recomputed from active `SUCCESS` payments.
- An auditable log entry is recorded with user ID, timestamp, and reason.

---

## 3. Database Schema (Flyway V19 & V20)

### `student_fees`
| Column | Type | Description |
|---|---|---|
| `id` | BIGINT PK | Primary key |
| `student_id` | BIGINT FK | References `students(id)` |
| `fee_type` | VARCHAR(30) | `COURSE_FEE`, `JOB_GUARANTEE_FEE`, `OTHER_FEE` |
| `course_id` | BIGINT FK NULL | References `courses(id)` |
| `batch_id` | BIGINT FK NULL | References `batches(id)` |
| `description` | VARCHAR(255) | Fee description / notes |
| `original_amount` | DECIMAL(10,2) | Base price before discount |
| `discount_amount` | DECIMAL(10,2) | Discount granted |
| `final_amount` | DECIMAL(10,2) | Net payable (`original - discount`) |
| `paid_amount` | DECIMAL(10,2) | Total verified payments |
| `balance_amount` | DECIMAL(10,2) | Remaining balance |
| `due_date` | DATE NULL | Final due date |
| `status` | VARCHAR(20) | `PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`, `WAIVED`, `CANCELLED` |

### `fee_installments`
| Column | Type | Description |
|---|---|---|
| `id` | BIGINT PK | Primary key |
| `student_fee_id` | BIGINT FK | References `student_fees(id)` |
| `installment_number` | INT | Sequential installment number (1, 2, 3...) |
| `due_date` | DATE | Date due |
| `amount` | DECIMAL(10,2) | Installment scheduled amount |
| `paid_amount` | DECIMAL(10,2) | Amount paid towards installment |
| `balance` | DECIMAL(10,2) | Remaining installment balance |
| `status` | VARCHAR(20) | `PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE` |

### `payments`
| Column | Type | Description |
|---|---|---|
| `id` | BIGINT PK | Primary key |
| `student_fee_id` | BIGINT FK | References `student_fees(id)` |
| `student_id` | BIGINT FK | References `students(id)` |
| `receipt_number` | VARCHAR(50) UNIQUE | `RBG-PAY-XXXXXX` |
| `payment_date` | DATE | Date payment was received |
| `payment_method` | VARCHAR(30) | `CASH`, `UPI`, `BANK_TRANSFER`, `CARD`, `CHEQUE`, `OTHER` |
| `transaction_reference` | VARCHAR(100) NULL | UPI ref / UTR / Cheque number |
| `amount` | DECIMAL(10,2) | Amount paid |
| `previous_balance` | DECIMAL(10,2) | Balance before payment |
| `remaining_balance` | DECIMAL(10,2) | Balance after payment |
| `status` | VARCHAR(20) | `SUCCESS`, `VOIDED`, `REVERSED` |
| `void_reason` | VARCHAR(255) NULL | Reason for reversal |

---

## 4. API Endpoints

### Fees Management
- `GET /api/fees`: Paginated fees list with filters (student search, course, batch, feeType, status).
- `POST /api/fees`: Create a new fee with optional installment schedule.
- `GET /api/fees/{id}`: Detailed fee breakdown, installments, and payment history.
- `PUT /api/fees/{id}`: Update fee details (description, due date, status).
- `POST /api/fees/batch-assign`: Bulk assign fees to all active students in a batch transactionally.
- `GET /api/fees/dashboard`: Institutional overview metrics (`totalFees`, `totalCollected`, `totalOutstanding`, `totalOverdue`).
- `GET /api/fees/batch/{batchId}/summary`: Batch financial summary.
- `GET /api/fees/course/{courseId}/summary`: Course financial summary.
- `GET /api/fees/job-guarantee/summary`: Job Guarantee financial metrics.

### Payment Collection
- `GET /api/payments`: Paginated payment transactions with search and filters.
- `POST /api/payments`: Record payment against a fee (validates amount, generates receipt, updates balances).
- `GET /api/payments/{id}`: View payment details.
- `POST /api/payments/{id}/void`: Reverse payment with mandatory reason.
- `GET /api/payments/{id}/receipt`: Get printable receipt details.

### Student Self-Service & Student 360
- `GET /api/students/{id}/fees`: Comprehensive Student 360 Fee Profile (Total Course Fee, JG Fee, Paid, Balance, Accounts).
- `GET /api/student/fees/my-fees`: Logged-in student's own fee profile.
- `GET /api/student/fees/my-payments`: Logged-in student's payment history.
- `GET /api/student/fees/my-receipts/{receiptNumber}`: Logged-in student's receipt view (enforces ownership; returns 403 if accessed by another student).

---

## 5. Security & Authorization
- **Permissions:**
  - `FEE_VIEW`: Access fees list, fee details, summaries.
  - `FEE_CREATE`: Create student fee, batch assign fee.
  - `FEE_UPDATE`: Edit fee metadata.
  - `FEE_DELETE`: Cancel/waive fee.
  - `PAYMENT_VIEW`: View payment transactions list.
  - `PAYMENT_CREATE`: Record payment.
  - `PAYMENT_DELETE`: Void/reverse payment.
  - `PAYMENT_RECEIPT_VIEW`: Access payment receipts.
  - `STUDENT_FEE_VIEW`: Student access to own fee records and receipts.
- **Ownership Verification:**
  - Students accessing `/api/student/fees/*` can only view their own receipts. Any attempt by Student A to view Student B's receipt number responds with `403 FORBIDDEN`.
