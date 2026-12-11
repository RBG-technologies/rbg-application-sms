-- Add temporary-password force-change flag on user accounts (MySQL 8)
ALTER TABLE users
    ADD COLUMN must_change_password TINYINT(1) NOT NULL DEFAULT 0;

