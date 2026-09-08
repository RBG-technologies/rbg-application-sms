-- V18: Create Online Exam and Assessment Engine Tables and Permissions

-- 1. Insert New Phase 7 Permissions
INSERT INTO `permissions` (`permission_name`, `description`) VALUES
('QUESTION_VIEW', 'View question bank and question details'),
('QUESTION_CREATE', 'Create new questions in question bank'),
('QUESTION_UPDATE', 'Update questions in question bank'),
('QUESTION_DELETE', 'Deactivate questions in question bank'),
('EXAM_PUBLISH', 'Publish online exams to students'),
('EXAM_EVALUATE', 'Manually evaluate descriptive and short answer questions'),
('EXAM_RESULT_PUBLISH', 'Publish exam results to students'),
('STUDENT_EXAM_TAKE', 'Permission for students to access and take eligible exams')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 2. Insert STUDENT Role
INSERT INTO `roles` (`role_name`, `description`) VALUES
('STUDENT', 'Enrolled Student with portal access to exams and results')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- 3. Map Permissions to Roles
-- 3.1 SUPER_ADMIN gets all permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r
CROSS JOIN `permissions` p
WHERE r.role_name = 'SUPER_ADMIN';

-- 3.2 ADMIN Permissions for Exams and Questions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'ADMIN'
AND p.permission_name IN (
    'QUESTION_VIEW', 'QUESTION_CREATE', 'QUESTION_UPDATE', 'QUESTION_DELETE',
    'EXAM_VIEW', 'EXAM_CREATE', 'EXAM_UPDATE', 'EXAM_DELETE',
    'EXAM_PUBLISH', 'EXAM_EVALUATE', 'EXAM_RESULT_PUBLISH',
    'RESULT_VIEW', 'RESULT_CREATE', 'RESULT_UPDATE'
);

-- 3.3 TRAINER Permissions for Exams, Questions, and Evaluation
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'TRAINER'
AND p.permission_name IN (
    'QUESTION_VIEW', 'QUESTION_CREATE', 'QUESTION_UPDATE', 'QUESTION_DELETE',
    'EXAM_VIEW', 'EXAM_CREATE', 'EXAM_UPDATE',
    'EXAM_PUBLISH', 'EXAM_EVALUATE', 'EXAM_RESULT_PUBLISH',
    'RESULT_VIEW', 'RESULT_CREATE', 'RESULT_UPDATE'
);

-- 3.4 STUDENT Permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'STUDENT'
AND p.permission_name IN (
    'STUDENT_EXAM_TAKE', 'EXAM_VIEW', 'RESULT_VIEW'
);

-- 4. Alter Students Table to link User Account (nullable)
ALTER TABLE `students`
ADD COLUMN `user_id` BIGINT NULL,
ADD CONSTRAINT `fk_students_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
ADD CONSTRAINT `uk_students_user_id` UNIQUE (`user_id`);

-- 5. Create Questions Table
CREATE TABLE IF NOT EXISTS `questions` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `course_id` BIGINT NOT NULL,
    `subject` VARCHAR(100) NOT NULL,
    `topic` VARCHAR(100) NOT NULL,
    `question_type` VARCHAR(30) NOT NULL,
    `question_text` TEXT NOT NULL,
    `difficulty` VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    `marks` DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
    `explanation` TEXT NULL,
    `evaluation_guide` TEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_questions_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT,
    INDEX `idx_questions_course_id` (`course_id`),
    INDEX `idx_questions_subject` (`subject`),
    INDEX `idx_questions_topic` (`topic`),
    INDEX `idx_questions_type` (`question_type`),
    INDEX `idx_questions_difficulty` (`difficulty`),
    INDEX `idx_questions_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Create Question Options Table
CREATE TABLE IF NOT EXISTS `question_options` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `question_id` BIGINT NOT NULL,
    `option_label` VARCHAR(5) NOT NULL,
    `option_text` TEXT NOT NULL,
    `is_correct` BOOLEAN NOT NULL DEFAULT FALSE,
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_question_options_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE CASCADE,
    INDEX `idx_question_options_question_id` (`question_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Create Online Exams Table
CREATE TABLE IF NOT EXISTS `online_exams` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `exam_name` VARCHAR(150) NOT NULL,
    `exam_type` VARCHAR(40) NOT NULL DEFAULT 'TOPIC_TEST',
    `course_id` BIGINT NOT NULL,
    `batch_id` BIGINT NOT NULL,
    `subject` VARCHAR(100) NULL,
    `description` TEXT NULL,
    `exam_date` DATE NOT NULL,
    `start_datetime` DATETIME NULL,
    `end_datetime` DATETIME NULL,
    `duration_minutes` INT NOT NULL,
    `max_marks` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `passing_marks` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_online_exams_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_online_exams_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE RESTRICT,
    INDEX `idx_online_exams_batch_id` (`batch_id`),
    INDEX `idx_online_exams_course_id` (`course_id`),
    INDEX `idx_online_exams_status` (`status`),
    INDEX `idx_online_exams_date` (`exam_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Create Exam Questions (Join Table)
CREATE TABLE IF NOT EXISTS `exam_questions` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `exam_id` BIGINT NOT NULL,
    `question_id` BIGINT NOT NULL,
    `sort_order` INT NOT NULL DEFAULT 0,
    `marks` DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
    CONSTRAINT `fk_exam_questions_exam` FOREIGN KEY (`exam_id`) REFERENCES `online_exams` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_exam_questions_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `uk_exam_questions_exam_question` UNIQUE (`exam_id`, `question_id`),
    INDEX `idx_exam_questions_exam_id` (`exam_id`),
    INDEX `idx_exam_questions_question_id` (`question_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Create Exam Attempts Table
CREATE TABLE IF NOT EXISTS `exam_attempts` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `exam_id` BIGINT NOT NULL,
    `student_id` BIGINT NOT NULL,
    `started_at` DATETIME NOT NULL,
    `expires_at` DATETIME NOT NULL,
    `submitted_at` DATETIME NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS',
    `score` DECIMAL(6, 2) NULL,
    `percentage` DECIMAL(5, 2) NULL,
    `result` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_exam_attempts_exam` FOREIGN KEY (`exam_id`) REFERENCES `online_exams` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_exam_attempts_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `uk_exam_attempts_exam_student` UNIQUE (`exam_id`, `student_id`),
    INDEX `idx_exam_attempts_exam_id` (`exam_id`),
    INDEX `idx_exam_attempts_student_id` (`student_id`),
    INDEX `idx_exam_attempts_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Create Exam Answers Table
CREATE TABLE IF NOT EXISTS `exam_answers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `attempt_id` BIGINT NOT NULL,
    `question_id` BIGINT NOT NULL,
    `answer_text` TEXT NULL,
    `selected_options` JSON NULL,
    `is_marked_for_review` BOOLEAN NOT NULL DEFAULT FALSE,
    `marks_awarded` DECIMAL(6, 2) NULL,
    `is_correct` BOOLEAN NULL,
    `evaluated_at` DATETIME NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_exam_answers_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_exam_answers_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `uk_exam_answers_attempt_question` UNIQUE (`attempt_id`, `question_id`),
    INDEX `idx_exam_answers_attempt_id` (`attempt_id`),
    INDEX `idx_exam_answers_question_id` (`question_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Create Descriptive Evaluations Table
CREATE TABLE IF NOT EXISTS `descriptive_evaluations` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `answer_id` BIGINT NOT NULL,
    `evaluator_id` BIGINT NOT NULL,
    `marks_awarded` DECIMAL(6, 2) NOT NULL,
    `feedback` TEXT NULL,
    `evaluated_at` DATETIME NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_descriptive_eval_answer` FOREIGN KEY (`answer_id`) REFERENCES `exam_answers` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_descriptive_eval_user` FOREIGN KEY (`evaluator_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
    INDEX `idx_descriptive_eval_answer_id` (`answer_id`),
    INDEX `idx_descriptive_eval_evaluator_id` (`evaluator_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
