-- V17: Enhance Attendance for Program Types and Add Job Guarantee Enrollment & Institute Holidays

-- 1. Alter Attendance Table to support program_type
ALTER TABLE `attendance`
    ADD COLUMN `program_type` VARCHAR(30) NOT NULL DEFAULT 'MAIN_COURSE' AFTER `attendance_date`;

-- Drop old unique constraint on (student_id, attendance_date)
ALTER TABLE `attendance`
    DROP INDEX `uk_attendance_student_date`;

-- Add new unique constraint on (student_id, attendance_date, program_type)
ALTER TABLE `attendance`
    ADD CONSTRAINT `uk_attendance_student_date_program` UNIQUE (`student_id`, `attendance_date`, `program_type`);

-- Add index for program and date queries
ALTER TABLE `attendance`
    ADD INDEX `idx_attendance_program_date` (`program_type`, `attendance_date`);

-- 2. Create Job Guarantee Enrollments Table
CREATE TABLE IF NOT EXISTS `job_guarantee_enrollments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `enrollment_date` DATE NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `remarks` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_jge_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_jge_student_id` (`student_id`),
    INDEX `idx_jge_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create Institute Holidays & Calendar Events Table
CREATE TABLE IF NOT EXISTS `institute_holidays` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `holiday_date` DATE NOT NULL,
    `holiday_name` VARCHAR(100) NOT NULL,
    `day_type` VARCHAR(30) NOT NULL DEFAULT 'HOLIDAY',
    `program_type` VARCHAR(30) NULL,
    `remarks` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    INDEX `idx_holiday_date` (`holiday_date`),
    INDEX `idx_holiday_program` (`program_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Seed Job Guarantee Permissions
INSERT INTO `permissions` (`permission_name`, `description`) VALUES
('JOB_GUARANTEE_VIEW', 'View job guarantee enrollments and students'),
('JOB_GUARANTEE_ENROLL', 'Enroll students into job guarantee program'),
('JOB_GUARANTEE_UPDATE', 'Update job guarantee enrollment status')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 5. Map Permissions to Roles
-- ADMIN and TRAINER
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('ADMIN', 'TRAINER')
AND p.permission_name IN ('JOB_GUARANTEE_VIEW', 'JOB_GUARANTEE_ENROLL', 'JOB_GUARANTEE_UPDATE');

-- COUNSELLOR, PLACEMENT, VIEWER (View only)
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('COUNSELLOR', 'PLACEMENT', 'VIEWER')
AND p.permission_name = 'JOB_GUARANTEE_VIEW';
