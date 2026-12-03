-- V24: Optimize Query Indexes for Institute High-Frequency Workflows

-- 1. Optimize Student Search and Batch Roster Queries
CREATE INDEX `idx_students_batch_status` ON `students` (`batch_id`, `status`);
CREATE INDEX `idx_students_fullname` ON `students` (`full_name`);

-- 2. Optimize Payment Financial Date Searches & Reports
CREATE INDEX `idx_payments_date` ON `payments` (`payment_date`);

-- 3. Optimize Fee Outstanding Status Checks & Ledgers
CREATE INDEX `idx_student_fees_student_status` ON `student_fees` (`student_id`, `status`);

-- 4. Optimize Online Exam Batch Assignment Lookup
CREATE INDEX `idx_online_exams_batch_status` ON `online_exams` (`batch_id`, `status`);
