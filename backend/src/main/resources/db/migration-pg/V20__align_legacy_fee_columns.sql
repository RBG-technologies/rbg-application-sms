-- V20: Align legacy fee columns for Phase 8 Fees and Payments module (PostgreSQL)

ALTER TABLE student_fees
    ALTER COLUMN total_fee DROP NOT NULL,
    ALTER COLUMN total_fee SET DEFAULT 0.00,
    ALTER COLUMN discount DROP NOT NULL,
    ALTER COLUMN discount SET DEFAULT 0.00,
    ALTER COLUMN final_fee DROP NOT NULL,
    ALTER COLUMN final_fee SET DEFAULT 0.00;

