-- V24: Optimize Query Indexes for Institute High-Frequency Workflows (PostgreSQL)

CREATE INDEX IF NOT EXISTS idx_students_batch_status ON students (batch_id, status);
CREATE INDEX IF NOT EXISTS idx_students_fullname ON students (full_name);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments (payment_date);
CREATE INDEX IF NOT EXISTS idx_student_fees_student_status ON student_fees (student_id, status);
CREATE INDEX IF NOT EXISTS idx_online_exams_batch_status ON online_exams (batch_id, status);

