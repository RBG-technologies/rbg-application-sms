-- V25: Create Notifications and Announcements System

-- 1. Create Notifications Table
CREATE TABLE IF NOT EXISTS `notifications` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `recipient_user_id` BIGINT NOT NULL,
    `student_id` BIGINT NULL,
    `type` VARCHAR(40) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `priority` VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
    `action_url` VARCHAR(255) NULL,
    `reference_type` VARCHAR(50) NULL,
    `reference_id` BIGINT NULL,
    `idempotency_key` VARCHAR(120) NULL UNIQUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `read_at` TIMESTAMP NULL,
    CONSTRAINT `fk_notif_recipient` FOREIGN KEY (`recipient_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_notif_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE SET NULL,
    INDEX `idx_notif_recipient` (`recipient_user_id`),
    INDEX `idx_notif_is_read` (`recipient_user_id`, `is_read`),
    INDEX `idx_notif_created_at` (`created_at`),
    INDEX `idx_notif_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Create Announcements Table
CREATE TABLE IF NOT EXISTS `announcements` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `title` VARCHAR(150) NOT NULL,
    `message` TEXT NOT NULL,
    `priority` VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    `target_audience` VARCHAR(30) NOT NULL DEFAULT 'ALL',
    `target_course_id` BIGINT NULL,
    `target_batch_id` BIGINT NULL,
    `target_role` VARCHAR(30) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    `start_date` DATE NULL,
    `expiry_date` DATE NULL,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_announcement_course` FOREIGN KEY (`target_course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_announcement_batch` FOREIGN KEY (`target_batch_id`) REFERENCES `batches` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_announcement_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_announcement_updater` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_announcement_status` (`status`),
    INDEX `idx_announcement_target` (`target_audience`),
    INDEX `idx_announcement_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Seed Notification & Announcement Permissions
INSERT INTO `permissions` (`permission_name`, `description`) VALUES
('NOTIFICATION_VIEW', 'View personal and permitted in-app notifications'),
('NOTIFICATION_MANAGE', 'Manage, trigger alerts and administer system notifications'),
('ANNOUNCEMENT_CREATE', 'Author, schedule, and publish institute announcements'),
('ANNOUNCEMENT_VIEW', 'View institute announcements and broadcasts')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 4. Map NOTIFICATION_VIEW and ANNOUNCEMENT_VIEW to all institute roles
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER', 'COUNSELLOR', 'ACCOUNTS', 'PLACEMENT', 'VIEWER')
AND p.permission_name IN ('NOTIFICATION_VIEW', 'ANNOUNCEMENT_VIEW');

-- 5. Map NOTIFICATION_MANAGE to SUPER_ADMIN and ADMIN
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN')
AND p.permission_name = 'NOTIFICATION_MANAGE';

-- 6. Map ANNOUNCEMENT_CREATE to SUPER_ADMIN, ADMIN, and TRAINER
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER')
AND p.permission_name = 'ANNOUNCEMENT_CREATE';
