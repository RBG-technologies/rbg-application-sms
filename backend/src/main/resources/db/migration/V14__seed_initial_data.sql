-- V14: Seed Initial Reference Data (Roles, Permissions, System Settings, Courses)

-- 1. Insert Initial Roles
INSERT INTO `roles` (`role_name`, `description`) VALUES
('SUPER_ADMIN', 'Super Administrator with unrestricted access'),
('ADMIN', 'Institute Administrator'),
('TRAINER', 'Faculty & Academic Trainer'),
('COUNSELLOR', 'Student Counsellor & Admissions'),
('ACCOUNTS', 'Fee Collections and Finance Management'),
('PLACEMENT', 'Corporate Relations and Placement Officer'),
('VIEWER', 'Read-only Access')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 2. Insert Permissions
INSERT INTO `permissions` (`permission_name`, `description`) VALUES
('STUDENT_VIEW', 'View student details and listings'),
('STUDENT_CREATE', 'Register new students'),
('STUDENT_UPDATE', 'Update student details'),
('STUDENT_DELETE', 'Deactivate or soft-delete students'),

('COURSE_VIEW', 'View courses'),
('COURSE_CREATE', 'Create courses'),
('COURSE_UPDATE', 'Update course details'),
('COURSE_DELETE', 'Deactivate courses'),

('BATCH_VIEW', 'View batches'),
('BATCH_CREATE', 'Create new batches'),
('BATCH_UPDATE', 'Update batch information'),
('BATCH_DELETE', 'Deactivate batches'),

('ATTENDANCE_VIEW', 'View daily/monthly attendance'),
('ATTENDANCE_CREATE', 'Record attendance'),
('ATTENDANCE_UPDATE', 'Modify attendance entries'),
('ATTENDANCE_DELETE', 'Delete attendance records'),

('EXAM_VIEW', 'View exams'),
('EXAM_CREATE', 'Create exams'),
('EXAM_UPDATE', 'Update exam details'),
('EXAM_DELETE', 'Delete exams'),

('RESULT_VIEW', 'View exam results'),
('RESULT_CREATE', 'Enter exam marks'),
('RESULT_UPDATE', 'Update exam marks'),

('CODING_VIEW', 'View coding tests and scores'),
('CODING_CREATE', 'Create coding tests'),
('CODING_UPDATE', 'Grade coding tests'),

('ASSIGNMENT_VIEW', 'View assignments and submissions'),
('ASSIGNMENT_CREATE', 'Create assignments'),
('ASSIGNMENT_UPDATE', 'Grade assignments'),

('FEE_VIEW', 'View student fee records'),
('FEE_CREATE', 'Configure student fee structure'),
('FEE_UPDATE', 'Modify student fees'),

('PAYMENT_VIEW', 'View payment transactions'),
('PAYMENT_CREATE', 'Record fee payments'),
('PAYMENT_UPDATE', 'Update payment records'),

('COMPANY_VIEW', 'View hiring companies'),
('COMPANY_CREATE', 'Add hiring companies'),
('COMPANY_UPDATE', 'Update company information'),

('INTERVIEW_VIEW', 'View interview schedules and history'),
('INTERVIEW_CREATE', 'Schedule interviews'),
('INTERVIEW_UPDATE', 'Update interview results'),

('PLACEMENT_VIEW', 'View placement status and reports'),
('PLACEMENT_CREATE', 'Record placement selection and offers'),
('PLACEMENT_UPDATE', 'Update placement outcomes'),

('DOCUMENT_VIEW', 'View student documents'),
('DOCUMENT_UPLOAD', 'Upload student documents'),
('DOCUMENT_DELETE', 'Delete student documents'),

('REPORT_VIEW', 'View management reports'),
('REPORT_EXPORT', 'Export reports in Excel format'),

('USER_VIEW', 'View staff users'),
('USER_CREATE', 'Create staff users'),
('USER_UPDATE', 'Update staff users'),
('USER_DELETE', 'Deactivate staff users'),

('SYSTEM_SETTINGS', 'Manage system settings and thresholds'),
('AUDIT_LOG_VIEW', 'View system audit logs')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 3. Map all Permissions to SUPER_ADMIN
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r
CROSS JOIN `permissions` p
WHERE r.role_name = 'SUPER_ADMIN';

-- 4. Seed Configurable System Settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `description`) VALUES
('attendance.minimum_percentage', '75', 'Minimum attendance percentage for interview eligibility'),
('exam.minimum_percentage', '70', 'Minimum examination average percentage for job guarantee'),
('coding.minimum_percentage', '70', 'Minimum coding assessment percentage for job guarantee'),
('assignment.minimum_percentage', '70', 'Minimum assignment completion percentage for job guarantee'),
('institute.prefix', 'RBG', 'Institute code prefix for student-facing IDs')
ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);

-- 5. Seed Reference Courses
INSERT INTO `courses` (`course_name`, `description`, `duration`, `fee`, `active`) VALUES
('Java Full Stack', 'Core Java, Spring Boot, Microservices, React, TypeScript, MySQL', '6 Months', 45000.00, TRUE),
('Software Testing', 'Manual Testing, Agile, JIRA, SQL, API Testing with Postman', '3 Months', 25000.00, TRUE),
('Automation Testing', 'Selenium WebDriver, TestNG, Cucumber BDD, REST Assured, Playwright', '4 Months', 35000.00, TRUE),
('Python', 'Python Programming, Django, REST Framework, PostgreSQL', '5 Months', 40000.00, TRUE),
('SQL', 'Relational Database Design, Complex Queries, Stored Procedures, Optimization', '2 Months', 15000.00, TRUE)
ON DUPLICATE KEY UPDATE `fee` = VALUES(`fee`);
