-- V6: Create Coding Tests and Coding Results

CREATE TABLE IF NOT EXISTS `coding_tests` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `test_name` VARCHAR(150) NOT NULL,
    `test_date` DATE NOT NULL,
    `course_id` BIGINT NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `max_score` DECIMAL(6, 2) NOT NULL DEFAULT 100.00,
    `passing_score` DECIMAL(6, 2) NOT NULL DEFAULT 60.00,
    `description` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_coding_tests_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_coding_tests_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE RESTRICT,
    INDEX `idx_coding_tests_batch_id` (`batch_id`),
    INDEX `idx_coding_tests_date` (`test_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `coding_results` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `coding_test_id` BIGINT NOT NULL,
    `student_id` BIGINT NOT NULL,
    `score` DECIMAL(6, 2) NOT NULL,
    `percentage` DECIMAL(5, 2) NOT NULL,
    `status` VARCHAR(20) NOT NULL,
    `remarks` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `uk_coding_results_test_student` UNIQUE (`coding_test_id`, `student_id`),
    CONSTRAINT `fk_coding_results_test` FOREIGN KEY (`coding_test_id`) REFERENCES `coding_tests` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_coding_results_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    INDEX `idx_coding_results_student_id` (`student_id`),
    INDEX `idx_coding_results_test_id` (`coding_test_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
