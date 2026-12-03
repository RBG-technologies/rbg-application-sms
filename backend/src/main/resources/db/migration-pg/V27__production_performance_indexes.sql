-- V27: Production Performance Indexes & Scalability Optimization (PostgreSQL)

CREATE INDEX IF NOT EXISTS idx_payments_student_date ON payments (student_id, payment_date);
CREATE INDEX IF NOT EXISTS idx_notif_recipient_read_created ON notifications (recipient_user_id, is_read, created_at);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam_status ON exam_attempts (exam_id, status);
CREATE INDEX IF NOT EXISTS idx_attendance_student_prog_date ON attendance (student_id, program_type, attendance_date);
CREATE INDEX IF NOT EXISTS idx_student_documents_student_status ON student_documents (student_id, status);
CREATE INDEX IF NOT EXISTS idx_certificates_student_status ON certificates (student_id, status);

