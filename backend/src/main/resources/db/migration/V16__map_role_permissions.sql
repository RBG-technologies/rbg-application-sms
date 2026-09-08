-- V16: Map Default Role Permissions for ADMIN, TRAINER, COUNSELLOR, ACCOUNTS, PLACEMENT, VIEWER

-- 1. ADMIN Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'ADMIN'
AND p.permission_name IN (
    'STUDENT_VIEW', 'STUDENT_CREATE', 'STUDENT_UPDATE', 'STUDENT_DELETE',
    'COURSE_VIEW', 'COURSE_CREATE', 'COURSE_UPDATE', 'COURSE_DELETE',
    'BATCH_VIEW', 'BATCH_CREATE', 'BATCH_UPDATE', 'BATCH_DELETE',
    'ATTENDANCE_VIEW', 'ATTENDANCE_CREATE', 'ATTENDANCE_UPDATE', 'ATTENDANCE_DELETE',
    'EXAM_VIEW', 'EXAM_CREATE', 'EXAM_UPDATE', 'EXAM_DELETE',
    'RESULT_VIEW', 'RESULT_CREATE', 'RESULT_UPDATE',
    'CODING_VIEW', 'CODING_CREATE', 'CODING_UPDATE',
    'ASSIGNMENT_VIEW', 'ASSIGNMENT_CREATE', 'ASSIGNMENT_UPDATE',
    'REPORT_VIEW', 'REPORT_EXPORT',
    'DOCUMENT_VIEW', 'DOCUMENT_UPLOAD', 'DOCUMENT_DELETE',
    'USER_VIEW', 'USER_CREATE', 'USER_UPDATE'
);

-- 2. TRAINER Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'TRAINER'
AND p.permission_name IN (
    'STUDENT_VIEW', 'COURSE_VIEW', 'BATCH_VIEW',
    'ATTENDANCE_VIEW', 'ATTENDANCE_CREATE', 'ATTENDANCE_UPDATE',
    'EXAM_VIEW', 'RESULT_VIEW', 'RESULT_CREATE', 'RESULT_UPDATE',
    'CODING_VIEW', 'CODING_CREATE', 'CODING_UPDATE',
    'ASSIGNMENT_VIEW', 'ASSIGNMENT_CREATE', 'ASSIGNMENT_UPDATE',
    'REPORT_VIEW'
);

-- 3. COUNSELLOR Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'COUNSELLOR'
AND p.permission_name IN (
    'STUDENT_VIEW', 'STUDENT_CREATE', 'STUDENT_UPDATE',
    'COURSE_VIEW', 'BATCH_VIEW', 'INTERVIEW_VIEW', 'REPORT_VIEW'
);

-- 4. ACCOUNTS Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'ACCOUNTS'
AND p.permission_name IN (
    'STUDENT_VIEW', 'FEE_VIEW', 'FEE_CREATE', 'FEE_UPDATE',
    'PAYMENT_VIEW', 'PAYMENT_CREATE', 'PAYMENT_UPDATE',
    'REPORT_VIEW', 'REPORT_EXPORT'
);

-- 5. PLACEMENT Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'PLACEMENT'
AND p.permission_name IN (
    'STUDENT_VIEW', 'COMPANY_VIEW', 'COMPANY_CREATE', 'COMPANY_UPDATE',
    'INTERVIEW_VIEW', 'INTERVIEW_CREATE', 'INTERVIEW_UPDATE',
    'PLACEMENT_VIEW', 'PLACEMENT_CREATE', 'PLACEMENT_UPDATE',
    'REPORT_VIEW', 'REPORT_EXPORT'
);

-- 6. VIEWER Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'VIEWER'
AND p.permission_name IN (
    'STUDENT_VIEW', 'COURSE_VIEW', 'BATCH_VIEW', 'ATTENDANCE_VIEW',
    'EXAM_VIEW', 'RESULT_VIEW', 'CODING_VIEW', 'ASSIGNMENT_VIEW', 'REPORT_VIEW'
);
