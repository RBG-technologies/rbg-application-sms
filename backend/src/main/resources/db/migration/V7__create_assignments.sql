-- V7: Create Assignments and Assignment Submissions

CREATE TABLE IF NOT EXISTS `assignments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `assignment_name` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `course_id` BIGINT NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `assigned_date` DATE NOT NULL,
    `due_date` DATE NOT NULL,
    `max_marks` DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_assignments_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_assignments_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE RESTRICT,
    INDEX `idx_assignments_batch_id` (`batch_id`),
    INDEX `idx_assignments_due_date` (`due_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `assignment_submissions` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `assignment_id` BIGINT NOT NULL,
    `student_id` BIGINT NOT NULL,
    `submission_date` TIMESTAMP NULL,
    `marks` DECIMAL(6, 2) NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    `file_path` VARCHAR(500) NULL,
    `remarks` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `uk_submissions_assignment_student` UNIQUE (`assignment_id`, `student_id`),
    CONSTRAINT `fk_submissions_assignment` FOREIGN KEY (`assignment_id`) REFERENCES `assignments` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_submissions_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_submissions_student_id` (`student_id`),
    INDEX `idx_submissions_assignment_id` (`assignment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
