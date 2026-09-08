-- =======================================================================
-- RBG Institute Student Management System - Database Schema (MySQL 5.7+ / 8.0+)
-- Architecture: Normalized Relational Model (3NF)
-- =======================================================================

CREATE DATABASE IF NOT EXISTS `rbg_institute_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `rbg_institute_db`;

-- Disable foreign key checks during initialization
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------
-- 1. Authentication & Authorization Tables
-- -----------------------------------------------------------------------

-- Permissions
DROP TABLE IF EXISTS `permissions`;
CREATE TABLE `permissions` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `permission_name` VARCHAR(100) NOT NULL UNIQUE,
    `description` VARCHAR(255) NULL,
    `category` VARCHAR(50) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roles
DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `role_name` VARCHAR(50) NOT NULL UNIQUE,
    `description` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Role-Permissions Join Table
DROP TABLE IF EXISTS `role_permissions`;
CREATE TABLE `role_permissions` (
    `role_id` BIGINT NOT NULL,
    `permission_id` BIGINT NOT NULL,
    PRIMARY KEY (`role_id`, `permission_id`),
    CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_role_permissions_perm` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Users
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `full_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(120) NOT NULL UNIQUE,
    `phone` VARCHAR(20) NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `last_login` TIMESTAMP NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_users_email` (`email`),
    INDEX `idx_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- User-Roles Join Table
DROP TABLE IF EXISTS `user_roles`;
CREATE TABLE `user_roles` (
    `user_id` BIGINT NOT NULL,
    `role_id` BIGINT NOT NULL,
    PRIMARY KEY (`user_id`, `role_id`),
    CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 2. Academics: Courses & Batches
-- -----------------------------------------------------------------------

-- Courses
DROP TABLE IF EXISTS `courses`;
CREATE TABLE `courses` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `course_name` VARCHAR(100) NOT NULL UNIQUE,
    `description` TEXT NULL,
    `duration_months` INT NOT NULL DEFAULT 6,
    `fee_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Batches
DROP TABLE IF EXISTS `batches`;
CREATE TABLE `batches` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `batch_number` INT NOT NULL UNIQUE,
    `batch_name` VARCHAR(100) NOT NULL,
    `course_id` BIGINT NOT NULL,
    `trainer_id` BIGINT NULL,
    `timing` VARCHAR(50) NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NULL,
    `status` ENUM('UPCOMING', 'ACTIVE', 'COMPLETED', 'ON_HOLD') NOT NULL DEFAULT 'ACTIVE',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_batches_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
    CONSTRAINT `fk_batches_trainer` FOREIGN KEY (`trainer_id`) REFERENCES `users` (`id`),
    INDEX `idx_batches_number` (`batch_number`),
    INDEX `idx_batches_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 3. Students
-- -----------------------------------------------------------------------

-- Students
DROP TABLE IF EXISTS `students`;
CREATE TABLE `students` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_code` VARCHAR(30) NOT NULL UNIQUE, -- RBG + batch_number + sequence e.g., RBG760001
    `full_name` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(20) NOT NULL UNIQUE,
    `email` VARCHAR(120) NOT NULL UNIQUE,
    `date_of_birth` DATE NULL,
    `gender` ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL,
    `address` TEXT NULL,
    `emergency_contact` VARCHAR(20) NULL,
    `qualification` VARCHAR(100) NULL,
    `stream` VARCHAR(100) NULL,
    `passed_out_year` INT NULL,
    `college_name` VARCHAR(200) NULL,
    `experience_type` ENUM('FRESHER', 'EXPERIENCED') NOT NULL DEFAULT 'FRESHER',
    `has_job_guarantee` BOOLEAN NOT NULL DEFAULT FALSE,
    `course_id` BIGINT NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'COMPLETED', 'DROPPED', 'PLACED') NOT NULL DEFAULT 'ACTIVE',
    `profile_photo_url` VARCHAR(255) NULL,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_students_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
    CONSTRAINT `fk_students_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`),
    CONSTRAINT `fk_students_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
    CONSTRAINT `fk_students_updater` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`),
    INDEX `idx_students_code` (`student_code`),
    INDEX `idx_students_phone` (`phone`),
    INDEX `idx_students_email` (`email`),
    INDEX `idx_students_batch` (`batch_id`),
    INDEX `idx_students_course` (`course_id`),
    INDEX `idx_students_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 4. Attendance & Job Guarantee Management
-- -----------------------------------------------------------------------

-- Job Guarantee Enrollments
DROP TABLE IF EXISTS `job_guarantee_enrollments`;
CREATE TABLE `job_guarantee_enrollments` (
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

-- Institute Holidays & Calendar Events
DROP TABLE IF EXISTS `institute_holidays`;
CREATE TABLE `institute_holidays` (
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

-- Attendance
DROP TABLE IF EXISTS `attendance`;
CREATE TABLE `attendance` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `attendance_date` DATE NOT NULL,
    `program_type` VARCHAR(30) NOT NULL DEFAULT 'MAIN_COURSE',
    `status` VARCHAR(20) NOT NULL,
    `remarks` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `uk_attendance_student_date_program` UNIQUE (`student_id`, `attendance_date`, `program_type`),
    CONSTRAINT `fk_attendance_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_attendance_student_id` (`student_id`),
    INDEX `idx_attendance_date` (`attendance_date`),
    INDEX `idx_attendance_program_date` (`program_type`, `attendance_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 5. Examinations & Results
-- -----------------------------------------------------------------------

-- Exams
DROP TABLE IF EXISTS `exams`;
CREATE TABLE `exams` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `exam_name` VARCHAR(150) NOT NULL,
    `subject` VARCHAR(100) NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `exam_date` DATE NOT NULL,
    `max_marks` DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
    `passing_marks` DECIMAL(6, 2) NOT NULL DEFAULT 40.00,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_exams_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`),
    CONSTRAINT `fk_exams_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
    INDEX `idx_exams_batch` (`batch_id`),
    INDEX `idx_exams_date` (`exam_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Exam Results
DROP TABLE IF EXISTS `exam_results`;
CREATE TABLE `exam_results` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `exam_id` BIGINT NOT NULL,
    `student_id` BIGINT NOT NULL,
    `marks_obtained` DECIMAL(6, 2) NOT NULL,
    `remarks` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_exam_student` (`exam_id`, `student_id`),
    CONSTRAINT `fk_exam_results_exam` FOREIGN KEY (`exam_id`) REFERENCES `exams` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_exam_results_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_exam_results_student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 6. Coding Assessments & Results
-- -----------------------------------------------------------------------

-- Coding Tests
DROP TABLE IF EXISTS `coding_tests`;
CREATE TABLE `coding_tests` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `test_name` VARCHAR(150) NOT NULL,
    `topic` VARCHAR(100) NOT NULL,
    `difficulty` ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
    `num_questions` INT NOT NULL DEFAULT 5,
    `max_score` DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
    `test_date` DATE NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_coding_tests_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`),
    CONSTRAINT `fk_coding_tests_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
    INDEX `idx_coding_batch` (`batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Coding Results
DROP TABLE IF EXISTS `coding_results`;
CREATE TABLE `coding_results` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `test_id` BIGINT NOT NULL,
    `student_id` BIGINT NOT NULL,
    `score` DECIMAL(6, 2) NOT NULL,
    `attempt_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `remarks` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_coding_test_student` (`test_id`, `student_id`),
    CONSTRAINT `fk_coding_results_test` FOREIGN KEY (`test_id`) REFERENCES `coding_tests` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_coding_results_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_coding_results_student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 7. Assignments & Submissions
-- -----------------------------------------------------------------------

-- Assignments
DROP TABLE IF EXISTS `assignments`;
CREATE TABLE `assignments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `assignment_title` VARCHAR(150) NOT NULL,
    `topic` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `assigned_date` DATE NOT NULL,
    `due_date` DATE NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `max_score` DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_assignments_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`),
    CONSTRAINT `fk_assignments_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
    INDEX `idx_assignments_batch` (`batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Assignment Submissions
DROP TABLE IF EXISTS `assignment_submissions`;
CREATE TABLE `assignment_submissions` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `assignment_id` BIGINT NOT NULL,
    `student_id` BIGINT NOT NULL,
    `status` ENUM('SUBMITTED', 'PENDING', 'LATE', 'NOT_SUBMITTED') NOT NULL DEFAULT 'PENDING',
    `submission_date` TIMESTAMP NULL,
    `score` DECIMAL(6, 2) NULL,
    `feedback` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_assignment_student` (`assignment_id`, `student_id`),
    CONSTRAINT `fk_submissions_assignment` FOREIGN KEY (`assignment_id`) REFERENCES `assignments` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_submissions_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_submissions_student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 8. Fees & Payments
-- -----------------------------------------------------------------------

-- Student Fees
DROP TABLE IF EXISTS `student_fees`;
CREATE TABLE `student_fees` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL UNIQUE,
    `total_fee` DECIMAL(10, 2) NOT NULL,
    `discount_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `final_fee` DECIMAL(10, 2) NOT NULL,
    `paid_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `pending_amount` DECIMAL(10, 2) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_student_fees_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payments
DROP TABLE IF EXISTS `payments`;
CREATE TABLE `payments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `payment_date` DATE NOT NULL,
    `payment_mode` ENUM('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER') NOT NULL,
    `transaction_reference` VARCHAR(100) NULL,
    `remarks` VARCHAR(255) NULL,
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_payments_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_payments_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
    INDEX `idx_payments_student` (`student_id`),
    INDEX `idx_payments_date` (`payment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 9. Companies, Interviews & Placement
-- -----------------------------------------------------------------------

-- Companies
DROP TABLE IF EXISTS `companies`;
CREATE TABLE `companies` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `company_name` VARCHAR(150) NOT NULL UNIQUE,
    `location` VARCHAR(100) NULL,
    `website` VARCHAR(200) NULL,
    `contact_person` VARCHAR(100) NULL,
    `contact_email` VARCHAR(120) NULL,
    `contact_phone` VARCHAR(20) NULL,
    `notes` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Interviews
DROP TABLE IF EXISTS `interviews`;
CREATE TABLE `interviews` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `company_id` BIGINT NOT NULL,
    `interview_date` DATETIME NOT NULL,
    `interview_type` VARCHAR(50) NOT NULL DEFAULT 'TECHNICAL',
    `round_number` INT NOT NULL DEFAULT 1,
    `status` ENUM('SCHEDULED', 'ATTENDED', 'SELECTED', 'REJECTED', 'PENDING', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    `remarks` TEXT NULL,
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_interviews_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_interviews_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_interviews_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
    INDEX `idx_interviews_student` (`student_id`),
    INDEX `idx_interviews_company` (`company_id`),
    INDEX `idx_interviews_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 10. Student Documents
-- -----------------------------------------------------------------------

-- Student Documents (metadata in MySQL, binary files stored on disk/object storage)
DROP TABLE IF EXISTS `student_documents`;
CREATE TABLE `student_documents` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `document_type` ENUM('PHOTO', 'RESUME', 'CERTIFICATE', 'EDUCATION', 'OFFER_LETTER', 'JOINING_LETTER', 'OTHER') NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `file_path` VARCHAR(500) NOT NULL,
    `file_size_bytes` BIGINT NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `uploaded_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_documents_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_documents_user` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`),
    INDEX `idx_documents_student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 11. System Settings & Audit Logs
-- -----------------------------------------------------------------------

-- System Settings
DROP TABLE IF EXISTS `system_settings`;
CREATE TABLE `system_settings` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `setting_key` VARCHAR(100) NOT NULL UNIQUE,
    `setting_value` VARCHAR(255) NOT NULL,
    `description` VARCHAR(255) NULL,
    `category` VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit Logs
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT NULL,
    `username` VARCHAR(50) NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `entity` VARCHAR(100) NOT NULL,
    `entity_id` VARCHAR(50) NULL,
    `old_value` JSON NULL,
    `new_value` JSON NULL,
    `ip_address` VARCHAR(50) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_audit_user` (`user_id`),
    INDEX `idx_audit_entity` (`entity`, `entity_id`),
    INDEX `idx_audit_timestamp` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;
