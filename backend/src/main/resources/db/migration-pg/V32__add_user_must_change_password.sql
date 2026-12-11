-- Add temporary-password force-change flag on user accounts (PostgreSQL)
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

