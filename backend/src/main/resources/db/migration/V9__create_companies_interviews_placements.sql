-- V9: Create Companies, Interviews, and Placements

CREATE TABLE IF NOT EXISTS `companies` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `company_name` VARCHAR(150) NOT NULL UNIQUE,
    `contact_person` VARCHAR(100) NULL,
    `email` VARCHAR(120) NULL,
    `phone` VARCHAR(20) NULL,
    `location` VARCHAR(100) NULL,
    `website` VARCHAR(200) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `interviews` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `company_id` BIGINT NOT NULL,
    `interview_date` DATETIME NOT NULL,
    `round_name` VARCHAR(50) NOT NULL DEFAULT 'TECHNICAL',
    `status` VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    `remarks` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_interviews_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_interviews_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE RESTRICT,
    INDEX `idx_interviews_student_id` (`student_id`),
    INDEX `idx_interviews_company_id` (`company_id`),
    INDEX `idx_interviews_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `placements` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `company_id` BIGINT NOT NULL,
    `job_title` VARCHAR(100) NOT NULL,
    `salary` DECIMAL(10, 2) NULL,
    `joining_date` DATE NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'SELECTED',
    `remarks` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_placements_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_placements_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE RESTRICT,
    INDEX `idx_placements_student_id` (`student_id`),
    INDEX `idx_placements_company_id` (`company_id`),
    INDEX `idx_placements_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
