-- =======================================================================
-- RBG Institute Student Management System - Seed Data
-- =======================================================================

USE `rbg_institute_db`;

-- 1. Insert System Settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `description`, `category`) VALUES
('ATTENDANCE_THRESHOLD_ELIGIBLE', '75.0', 'Minimum attendance percentage for interview eligibility', 'ATTENDANCE'),
('ATTENDANCE_THRESHOLD_WARNING', '60.0', 'Attendance threshold below which students receive warnings', 'ATTENDANCE'),
('JOB_GUARANTEE_MIN_ATTENDANCE', '75.0', 'Job guarantee minimum attendance percentage', 'JOB_GUARANTEE'),
('JOB_GUARANTEE_MIN_EXAM', '70.0', 'Job guarantee minimum exam score percentage', 'JOB_GUARANTEE'),
('JOB_GUARANTEE_MIN_CODING', '70.0', 'Job guarantee minimum coding assessment percentage', 'JOB_GUARANTEE'),
('JOB_GUARANTEE_MIN_ASSIGNMENT', '70.0', 'Job guarantee minimum assignment completion percentage', 'JOB_GUARANTEE'),
('INSTITUTE_NAME', 'RBG Institute of Technology & Training', 'Institute display name', 'INSTITUTE'),
('INSTITUTE_CODE', 'RBG', 'Institute code prefix for student IDs', 'INSTITUTE')
ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);

-- 2. Insert Permissions
INSERT INTO `permissions` (`permission_name`, `description`, `category`) VALUES
('STUDENT_VIEW', 'View student records and profiles', 'STUDENT'),
('STUDENT_CREATE', 'Register new students', 'STUDENT'),
('STUDENT_UPDATE', 'Edit existing student details', 'STUDENT'),
('STUDENT_DELETE', 'Deactivate or soft-delete students', 'STUDENT'),

('COURSE_VIEW', 'View course list and details', 'COURSE'),
('COURSE_CREATE', 'Add new course', 'COURSE'),
('COURSE_UPDATE', 'Update course details', 'COURSE'),
('COURSE_DELETE', 'Deactivate course', 'COURSE'),

('BATCH_VIEW', 'View batch records', 'BATCH'),
('BATCH_CREATE', 'Create new batch', 'BATCH'),
('BATCH_UPDATE', 'Update batch details', 'BATCH'),
('BATCH_DELETE', 'Deactivate batch', 'BATCH'),

('ATTENDANCE_VIEW', 'View daily/monthly attendance', 'ATTENDANCE'),
('ATTENDANCE_CREATE', 'Mark batch attendance', 'ATTENDANCE'),
('ATTENDANCE_UPDATE', 'Edit saved attendance', 'ATTENDANCE'),
('ATTENDANCE_DELETE', 'Delete attendance record', 'ATTENDANCE'),

('EXAM_VIEW', 'View exams and results', 'EXAM'),
('EXAM_CREATE', 'Schedule exams', 'EXAM'),
('EXAM_UPDATE', 'Update exam details', 'EXAM'),
('EXAM_DELETE', 'Delete exam', 'EXAM'),
('RESULT_CREATE', 'Enter exam marks', 'EXAM'),
('RESULT_UPDATE', 'Update exam marks', 'EXAM'),

('CODING_VIEW', 'View coding assessments and results', 'CODING'),
('CODING_CREATE', 'Create coding tests', 'CODING'),
('CODING_UPDATE', 'Enter/update coding assessment scores', 'CODING'),

('ASSIGNMENT_VIEW', 'View assignments and submissions', 'ASSIGNMENT'),
('ASSIGNMENT_CREATE', 'Create new assignments', 'ASSIGNMENT'),
('ASSIGNMENT_UPDATE', 'Grade and update assignments', 'ASSIGNMENT'),

('FEE_VIEW', 'View student fee details', 'FEES'),
('FEE_CREATE', 'Assign and configure student fees', 'FEES'),
('FEE_UPDATE', 'Update student fee structures', 'FEES'),
('PAYMENT_CREATE', 'Record fee payments', 'FEES'),

('COMPANY_VIEW', 'View hiring companies', 'PLACEMENT'),
('COMPANY_CREATE', 'Add hiring companies', 'PLACEMENT'),
('COMPANY_UPDATE', 'Update hiring company details', 'PLACEMENT'),

('INTERVIEW_VIEW', 'View interview schedules and history', 'PLACEMENT'),
('INTERVIEW_CREATE', 'Schedule candidate interviews', 'PLACEMENT'),
('INTERVIEW_UPDATE', 'Update interview outcomes and rounds', 'PLACEMENT'),

('PLACEMENT_VIEW', 'View placement dashboard and tracking', 'PLACEMENT'),
('PLACEMENT_CREATE', 'Record placement selections and offers', 'PLACEMENT'),
('PLACEMENT_UPDATE', 'Update joining status', 'PLACEMENT'),

('REPORT_VIEW', 'View analytical reports', 'REPORTS'),
('REPORT_EXPORT', 'Export Excel and PDF reports', 'REPORTS'),

('DOCUMENT_VIEW', 'View student documents', 'DOCUMENTS'),
('DOCUMENT_UPLOAD', 'Upload student documents', 'DOCUMENTS'),
('DOCUMENT_DELETE', 'Delete student documents', 'DOCUMENTS'),

('USER_VIEW', 'View system users and status', 'USER_MANAGEMENT'),
('USER_CREATE', 'Create staff user accounts', 'USER_MANAGEMENT'),
('USER_UPDATE', 'Update user profiles and roles', 'USER_MANAGEMENT'),
('USER_DELETE', 'Deactivate staff user accounts', 'USER_MANAGEMENT'),

('SYSTEM_SETTINGS', 'Manage system settings and thresholds', 'SETTINGS'),
('AUDIT_LOG_VIEW', 'View system audit logs', 'AUDIT')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 3. Insert Roles
INSERT INTO `roles` (`role_name`, `description`) VALUES
('SUPER_ADMIN', 'Complete institute and system administrative access'),
('ADMIN', 'Institute operations and management staff'),
('TRAINER', 'Faculty member managing batches, attendance, exams, coding, assignments'),
('COUNSELLOR', 'Student onboarding, admissions, and general queries'),
('ACCOUNTS', 'Fee collection, receipt generation, and financial reporting'),
('PLACEMENT', 'Company relations, interview tracking, and student placement'),
('VIEWER', 'Read-only access to authorized reports and student summaries')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 4. Map Permissions to SUPER_ADMIN (All Permissions)
INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r
CROSS JOIN `permissions` p
WHERE r.role_name = 'SUPER_ADMIN'
ON DUPLICATE KEY UPDATE `role_id` = VALUES(`role_id`);

-- 5. Seed Initial Courses
INSERT INTO `courses` (`course_name`, `description`, `duration_months`, `fee_amount`, `is_active`) VALUES
('Java Full Stack', 'Comprehensive Core Java, Spring Boot, Microservices, React, TypeScript, MySQL, Docker', 6, 45000.00, TRUE),
('Python Full Stack', 'Python, Django, FastAPI, React, PostgreSQL, REST APIs', 6, 42000.00, TRUE),
('Automation Testing', 'Core Java, Selenium WebDriver, TestNG, Cucumber BDD, REST Assured, Playwright, CI/CD', 4, 35000.00, TRUE),
('Manual Testing', 'SDLC, STLC, Agile Scrum, Test Case Design, Defect Lifecycle, JIRA, SQL Basics', 3, 25000.00, TRUE),
('Data Analytics', 'Python, Advanced SQL, Power BI, Tableau, Pandas, NumPy, Business Statistics', 4, 38000.00, TRUE)
ON DUPLICATE KEY UPDATE `fee_amount` = VALUES(`fee_amount`);

-- 6. Seed Initial Demo Users
-- Password for all seed users is: Admin@123 (BCrypt: $2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lR0e0uTzEa4h9wU5D3qG1V0vJ3K2y)
INSERT INTO `users` (`username`, `full_name`, `email`, `phone`, `password_hash`, `is_active`) VALUES
('admin', 'Super Administrator', 'admin@rbginstitute.com', '9876543210', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lR0e0uTzEa4h9wU5D3qG1V0vJ3K2y', TRUE),
('john', 'John Doe (Trainer)', 'john.trainer@rbginstitute.com', '9876543211', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lR0e0uTzEa4h9wU5D3qG1V0vJ3K2y', TRUE),
('priya', 'Priya Sharma (Accounts)', 'priya.accounts@rbginstitute.com', '9876543212', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lR0e0uTzEa4h9wU5D3qG1V0vJ3K2y', TRUE),
('rahul', 'Rahul Verma (Placement)', 'rahul.placement@rbginstitute.com', '9876543213', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lR0e0uTzEa4h9wU5D3qG1V0vJ3K2y', TRUE)
ON DUPLICATE KEY UPDATE `full_name` = VALUES(`full_name`);

-- 7. Assign Roles to Seed Users
INSERT INTO `user_roles` (`user_id`, `role_id`)
SELECT u.id, r.id FROM `users` u, `roles` r WHERE u.username = 'admin' AND r.role_name = 'SUPER_ADMIN'
ON DUPLICATE KEY UPDATE `user_id` = VALUES(`user_id`);

INSERT INTO `user_roles` (`user_id`, `role_id`)
SELECT u.id, r.id FROM `users` u, `roles` r WHERE u.username = 'john' AND r.role_name = 'TRAINER'
ON DUPLICATE KEY UPDATE `user_id` = VALUES(`user_id`);

INSERT INTO `user_roles` (`user_id`, `role_id`)
SELECT u.id, r.id FROM `users` u, `roles` r WHERE u.username = 'priya' AND r.role_name = 'ACCOUNTS'
ON DUPLICATE KEY UPDATE `user_id` = VALUES(`user_id`);

INSERT INTO `user_roles` (`user_id`, `role_id`)
SELECT u.id, r.id FROM `users` u, `roles` r WHERE u.username = 'rahul' AND r.role_name = 'PLACEMENT'
ON DUPLICATE KEY UPDATE `user_id` = VALUES(`user_id`);

-- 8. Seed Sample Batches (76 & 77)
INSERT INTO `batches` (`batch_number`, `batch_name`, `course_id`, `trainer_id`, `timing`, `start_date`, `status`)
SELECT 76, 'Java Full Stack Morning Batch 76', c.id, u.id, '10:30 AM - 12:30 PM', '2026-01-15', 'ACTIVE'
FROM `courses` c, `users` u
WHERE c.course_name = 'Java Full Stack' AND u.username = 'john'
ON DUPLICATE KEY UPDATE `batch_name` = VALUES(`batch_name`);

INSERT INTO `batches` (`batch_number`, `batch_name`, `course_id`, `trainer_id`, `timing`, `start_date`, `status`)
SELECT 77, 'Java Full Stack Evening Batch 77', c.id, u.id, '04:00 PM - 06:00 PM', '2026-02-01', 'ACTIVE'
FROM `courses` c, `users` u
WHERE c.course_name = 'Java Full Stack' AND u.username = 'john'
ON DUPLICATE KEY UPDATE `batch_name` = VALUES(`batch_name`);

-- 9. Seed Sample Students with RBG{batch}{seq} pattern
INSERT INTO `students` (
    `student_code`, `full_name`, `phone`, `email`, `date_of_birth`, `gender`,
    `address`, `qualification`, `stream`, `passed_out_year`, `college_name`,
    `experience_type`, `has_job_guarantee`, `course_id`, `batch_id`, `status`
)
SELECT
    'RBG760001', 'Aarav Sharma', '9123456780', 'aarav.sharma@example.com', '2002-05-14', 'MALE',
    'Hyderabad, Telangana', 'B.Tech', 'Computer Science', 2024, 'JNTU Hyderabad',
    'FRESHER', TRUE, c.id, b.id, 'ACTIVE'
FROM `courses` c, `batches` b
WHERE c.course_name = 'Java Full Stack' AND b.batch_number = 76
ON DUPLICATE KEY UPDATE `full_name` = VALUES(`full_name`);

INSERT INTO `students` (
    `student_code`, `full_name`, `phone`, `email`, `date_of_birth`, `gender`,
    `address`, `qualification`, `stream`, `passed_out_year`, `college_name`,
    `experience_type`, `has_job_guarantee`, `course_id`, `batch_id`, `status`
)
SELECT
    'RBG760002', 'Ananya Patel', '9123456781', 'ananya.patel@example.com', '2001-11-20', 'FEMALE',
    'Bengaluru, Karnataka', 'B.E.', 'Information Technology', 2023, 'VTU Belagavi',
    'EXPERIENCED', TRUE, c.id, b.id, 'ACTIVE'
FROM `courses` c, `batches` b
WHERE c.course_name = 'Java Full Stack' AND b.batch_number = 76
ON DUPLICATE KEY UPDATE `full_name` = VALUES(`full_name`);

INSERT INTO `students` (
    `student_code`, `full_name`, `phone`, `email`, `date_of_birth`, `gender`,
    `address`, `qualification`, `stream`, `passed_out_year`, `college_name`,
    `experience_type`, `has_job_guarantee`, `course_id`, `batch_id`, `status`
)
SELECT
    'RBG770001', 'Rohan Gupta', '9123456782', 'rohan.gupta@example.com', '2003-02-10', 'MALE',
    'Pune, Maharashtra', 'B.Tech', 'Electronics', 2024, 'Pune University',
    'FRESHER', FALSE, c.id, b.id, 'ACTIVE'
FROM `courses` c, `batches` b
WHERE c.course_name = 'Java Full Stack' AND b.batch_number = 77
ON DUPLICATE KEY UPDATE `full_name` = VALUES(`full_name`);
