-- V20: Align legacy fee columns for Phase 8 Fees and Payments module

ALTER TABLE `student_fees`
    MODIFY COLUMN `total_fee` DECIMAL(10, 2) NULL DEFAULT 0.00,
    MODIFY COLUMN `discount` DECIMAL(10, 2) NULL DEFAULT 0.00,
    MODIFY COLUMN `final_fee` DECIMAL(10, 2) NULL DEFAULT 0.00;
