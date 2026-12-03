-- V27: Production Performance Indexes & Scalability Optimization

-- 1. Student Payments Composite Index for Student 360 & Financial Ledger
CREATE INDEX `idx_payments_student_date` ON `payments` (`student_id`, `payment_date`);

-- 2. Notification Composite Covering Index for Unread Counts & Alert Fetching
CREATE INDEX `idx_notif_recipient_read_created` ON `notifications` (`recipient_user_id`, `is_read`, `created_at`);

-- 3. Online Exam Attempts Composite Index for Batch Results & Evaluation Queries
CREATE INDEX `idx_exam_attempts_exam_status` ON `exam_attempts` (`exam_id`, `status`);

-- 4. Attendance Student & Program Type Composite Index for Range Queries
CREATE INDEX `idx_attendance_student_prog_date` ON `attendance` (`student_id`, `program_type`, `attendance_date`);

-- 5. Student Document Status Index for Active Document Retrieval
CREATE INDEX `idx_student_documents_student_status` ON `student_documents` (`student_id`, `status`);

-- 6. Certificates Student Status Index for Quick Completion Lookups
CREATE INDEX `idx_certificates_student_status` ON `certificates` (`student_id`, `status`);
