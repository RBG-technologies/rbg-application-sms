-- V26: Phase 20 Advanced Features (Documents enhancement, Batch capacity & trainer, Notes, Follow-ups, Certificates, Permissions)

-- 1. Batch Capacity & Trainer User Assignment
ALTER TABLE `batches`
    ADD COLUMN `max_capacity` INT NOT NULL DEFAULT 30,
    ADD COLUMN `trainer_user_id` BIGINT NULL,
    ADD CONSTRAINT `fk_batches_trainer_user` FOREIGN KEY (`trainer_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- 2. Enhance Student Documents
ALTER TABLE `student_documents`
    ADD COLUMN `document_title` VARCHAR(255) NULL,
    ADD COLUMN `file_size` BIGINT NULL,
    ADD COLUMN `mime_type` VARCHAR(100) NULL,
    ADD COLUMN `version` INT NOT NULL DEFAULT 1,
    ADD COLUMN `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';

-- 3. Student Notes Table
CREATE TABLE IF NOT EXISTS `student_notes` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `note` TEXT NOT NULL,
    `note_type` VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_student_notes_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_student_notes_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    INDEX `idx_student_notes_student_id` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Student Follow-ups Table
CREATE TABLE IF NOT EXISTS `student_follow_ups` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `assigned_to` BIGINT NULL,
    `due_date` DATE NOT NULL,
    `purpose` VARCHAR(50) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    `notes` TEXT NULL,
    `created_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `completed_at` TIMESTAMP NULL,
    CONSTRAINT `fk_follow_ups_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_follow_ups_assigned_to` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_follow_ups_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    INDEX `idx_follow_ups_student_id` (`student_id`),
    INDEX `idx_follow_ups_due_date` (`due_date`),
    INDEX `idx_follow_ups_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Certificates Table
CREATE TABLE IF NOT EXISTS `certificates` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_id` BIGINT NOT NULL,
    `course_id` BIGINT NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `certificate_number` VARCHAR(60) NOT NULL UNIQUE,
    `issue_date` DATE NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'ISSUED',
    `is_override` BOOLEAN NOT NULL DEFAULT FALSE,
    `override_reason` TEXT NULL,
    `issued_by` BIGINT NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_certificates_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_certificates_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_certificates_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_certificates_issued_by` FOREIGN KEY (`issued_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
    INDEX `idx_certificates_student_id` (`student_id`),
    INDEX `idx_certificates_number` (`certificate_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Insert New Permissions
INSERT IGNORE INTO `permissions` (`permission_name`, `description`) VALUES
    ('CERTIFICATE_VIEW', 'View student completion certificates'),
    ('CERTIFICATE_GENERATE', 'Generate or override student completion certificates'),
    ('FOLLOW_UP_VIEW', 'View student follow-ups and counselling notes'),
    ('FOLLOW_UP_MANAGE', 'Create and update student follow-ups and notes'),
    ('STUDENT_IMPORT', 'Bulk import students from Excel spreadsheet');

-- 7. Map Permissions to Roles
-- Map all new permissions to ADMIN
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'ADMIN'
AND p.permission_name IN (
    'CERTIFICATE_VIEW', 'CERTIFICATE_GENERATE',
    'FOLLOW_UP_VIEW', 'FOLLOW_UP_MANAGE',
    'STUDENT_IMPORT'
);

-- Map follow-up and certificate view to COUNSELLOR
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'COUNSELLOR'
AND p.permission_name IN (
    'FOLLOW_UP_VIEW', 'FOLLOW_UP_MANAGE', 'CERTIFICATE_VIEW'
);

-- Map certificate and follow-up view to TRAINER
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'TRAINER'
AND p.permission_name IN (
    'CERTIFICATE_VIEW', 'FOLLOW_UP_VIEW'
);

-- Map certificate view to ACCOUNTS and PLACEMENT
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('ACCOUNTS', 'PLACEMENT')
AND p.permission_name = 'CERTIFICATE_VIEW';
