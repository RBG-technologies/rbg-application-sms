-- V19: Enhance Fees and Payments Management Engine for Phase 8

-- 1. Modify student_fees: drop single student_id unique constraint to allow multiple fees (Course Fee, Job Guarantee Fee, etc.)
ALTER TABLE `student_fees` DROP INDEX `student_id`;

-- 2. Add columns to student_fees
ALTER TABLE `student_fees`
    ADD COLUMN `fee_type` VARCHAR(30) NOT NULL DEFAULT 'COURSE_FEE' AFTER `student_id`,
    ADD COLUMN `course_id` BIGINT NULL AFTER `fee_type`,
    ADD COLUMN `batch_id` BIGINT NULL AFTER `course_id`,
    ADD COLUMN `description` VARCHAR(255) NULL AFTER `batch_id`,
    ADD COLUMN `original_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `description`,
    ADD COLUMN `discount_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `original_amount`,
    ADD COLUMN `final_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `discount_amount`,
    ADD COLUMN `paid_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `final_amount`,
    ADD COLUMN `balance_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `paid_amount`;

-- Copy existing legacy data into new standardized columns
UPDATE `student_fees`
SET `original_amount` = `total_fee`,
    `discount_amount` = `discount`,
    `final_amount` = `final_fee`,
    `balance_amount` = `final_fee`;

-- Add foreign keys and indexes for student_fees
ALTER TABLE `student_fees`
    ADD CONSTRAINT `fk_student_fees_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL,
    ADD CONSTRAINT `fk_student_fees_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE SET NULL,
    ADD INDEX `idx_student_fees_type` (`fee_type`),
    ADD INDEX `idx_student_fees_course` (`course_id`),
    ADD INDEX `idx_student_fees_batch` (`batch_id`);

-- 3. Create fee_installments table
CREATE TABLE IF NOT EXISTS `fee_installments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `student_fee_id` BIGINT NOT NULL,
    `installment_number` INT NOT NULL,
    `due_date` DATE NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `paid_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `balance` DECIMAL(10, 2) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by` BIGINT NULL,
    `updated_by` BIGINT NULL,
    CONSTRAINT `fk_installments_fee` FOREIGN KEY (`student_fee_id`) REFERENCES `student_fees` (`id`) ON DELETE CASCADE,
    INDEX `idx_installments_fee_id` (`student_fee_id`),
    INDEX `idx_installments_due_date` (`due_date`),
    INDEX `idx_installments_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Enhance payments table
ALTER TABLE `payments`
    ADD COLUMN `student_id` BIGINT NULL AFTER `student_fee_id`,
    ADD COLUMN `receipt_number` VARCHAR(50) NULL AFTER `transaction_reference`,
    ADD COLUMN `previous_balance` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `amount`,
    ADD COLUMN `remaining_balance` DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `previous_balance`,
    ADD COLUMN `status` VARCHAR(20) NOT NULL DEFAULT 'SUCCESS' AFTER `receipt_number`,
    ADD COLUMN `void_reason` VARCHAR(255) NULL AFTER `status`,
    ADD COLUMN `voided_at` TIMESTAMP NULL AFTER `void_reason`,
    ADD COLUMN `voided_by` BIGINT NULL AFTER `voided_at`,
    ADD COLUMN `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER `created_at`,
    ADD COLUMN `updated_by` BIGINT NULL AFTER `created_by`;

-- Backfill student_id for existing payments from student_fees
UPDATE `payments` p
JOIN `student_fees` sf ON p.student_fee_id = sf.id
SET p.student_id = sf.student_id;

-- Add foreign key, unique constraint and indexes for payments
ALTER TABLE `payments`
    ADD CONSTRAINT `fk_payments_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
    ADD UNIQUE INDEX `idx_payments_receipt_number` (`receipt_number`),
    ADD INDEX `idx_payments_student_id` (`student_id`),
    ADD INDEX `idx_payments_status` (`status`);

-- 5. Create atomic payment receipt sequence counter
CREATE TABLE IF NOT EXISTS `payment_receipt_sequences` (
    `id` INT PRIMARY KEY,
    `current_val` BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT IGNORE INTO `payment_receipt_sequences` (`id`, `current_val`) VALUES (1, 0);

-- 6. Seed Permissions for Fees & Payments
INSERT IGNORE INTO `permissions` (`permission_name`, `description`) VALUES
('FEE_DELETE', 'Cancel or delete fee records'),
('PAYMENT_DELETE', 'Void or reverse payment records'),
('PAYMENT_RECEIPT_VIEW', 'View and print payment receipts'),
('STUDENT_FEE_VIEW', 'View personal fee and payment history as student');

-- Map permissions to SUPER_ADMIN (role_id = 1)
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT 1, p.id FROM `permissions` p
WHERE p.permission_name IN ('FEE_DELETE', 'PAYMENT_DELETE', 'PAYMENT_RECEIPT_VIEW', 'STUDENT_FEE_VIEW');

-- Map permissions to ADMIN (role_id = 2) if exists
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r, `permissions` p
WHERE r.role_name = 'ADMIN'
AND p.permission_name IN ('FEE_VIEW', 'FEE_CREATE', 'FEE_UPDATE', 'FEE_DELETE', 'PAYMENT_VIEW', 'PAYMENT_CREATE', 'PAYMENT_UPDATE', 'PAYMENT_DELETE', 'PAYMENT_RECEIPT_VIEW');

-- Map permissions to ACCOUNTS (role_id = 4 or role_name = 'ACCOUNTS') if exists
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r, `permissions` p
WHERE r.role_name = 'ACCOUNTS'
AND p.permission_name IN ('FEE_VIEW', 'FEE_CREATE', 'FEE_UPDATE', 'FEE_DELETE', 'PAYMENT_VIEW', 'PAYMENT_CREATE', 'PAYMENT_UPDATE', 'PAYMENT_DELETE', 'PAYMENT_RECEIPT_VIEW', 'STUDENT_VIEW', 'BATCH_VIEW', 'COURSE_VIEW');

-- Map permissions to STUDENT (role_name = 'STUDENT')
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r, `permissions` p
WHERE r.role_name = 'STUDENT'
AND p.permission_name IN ('STUDENT_FEE_VIEW', 'PAYMENT_RECEIPT_VIEW');
