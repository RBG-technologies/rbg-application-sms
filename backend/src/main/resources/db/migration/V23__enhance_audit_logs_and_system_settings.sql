-- V23: Enhance Audit Logs and System Settings for Phase 12

-- 1. Enhance audit_logs with description, user_agent, and status
ALTER TABLE `audit_logs`
ADD COLUMN `description` VARCHAR(255) NULL AFTER `entity_id`,
ADD COLUMN `user_agent` VARCHAR(255) NULL AFTER `ip_address`,
ADD COLUMN `status` VARCHAR(20) NOT NULL DEFAULT 'SUCCESS' AFTER `user_agent`;

CREATE INDEX `idx_audit_logs_action` ON `audit_logs` (`action`);
CREATE INDEX `idx_audit_logs_status` ON `audit_logs` (`status`);

-- 2. Enhance system_settings with category, data_type, and is_editable
ALTER TABLE `system_settings`
ADD COLUMN `category` VARCHAR(50) NOT NULL DEFAULT 'Application' AFTER `description`,
ADD COLUMN `data_type` VARCHAR(20) NOT NULL DEFAULT 'STRING' AFTER `category`,
ADD COLUMN `is_editable` BOOLEAN NOT NULL DEFAULT TRUE AFTER `data_type`;

-- 3. Update categories and data types for pre-existing system settings
UPDATE `system_settings` SET `category` = 'Attendance', `data_type` = 'DECIMAL' WHERE `setting_key` = 'attendance.minimum_percentage';
UPDATE `system_settings` SET `category` = 'Exams', `data_type` = 'DECIMAL' WHERE `setting_key` = 'exam.minimum_percentage';
UPDATE `system_settings` SET `category` = 'Exams', `data_type` = 'DECIMAL' WHERE `setting_key` = 'coding.minimum_percentage';
UPDATE `system_settings` SET `category` = 'Exams', `data_type` = 'DECIMAL' WHERE `setting_key` = 'assignment.minimum_percentage';
UPDATE `system_settings` SET `category` = 'Institute', `data_type` = 'STRING' WHERE `setting_key` = 'institute.prefix';

-- 4. Seed Institute and Application system settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `description`, `category`, `data_type`, `is_editable`) VALUES
('institute.name', 'RBG Technologies', 'Official Registered Institute Name', 'Institute', 'STRING', TRUE),
('institute.email', 'info@rbgtechnologies.com', 'Institute Official Inquiries Email', 'Institute', 'STRING', TRUE),
('institute.phone', '+91 98765 43210', 'Primary Administrative Contact Phone', 'Institute', 'STRING', TRUE),
('institute.address', 'Plot No. 42, HITEC City, Hyderabad, Telangana 500081, India', 'Campus Address for Invoicing & Reports', 'Institute', 'STRING', TRUE),
('institute.website', 'https://rbgtechnologies.com', 'Official Portal and Website URL', 'Institute', 'STRING', TRUE),
('application.name', 'RBG Technologies SMS', 'Application Display Title', 'Application', 'STRING', TRUE),
('application.default_page_size', '25', 'Default Records per Page for Tables', 'Application', 'INTEGER', TRUE),
('application.currency', 'INR', 'Default Operational Currency (INR ₹)', 'Application', 'STRING', FALSE)
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`), `category` = VALUES(`category`), `data_type` = VALUES(`data_type`);

-- 5. Map SYSTEM_SETTINGS and AUDIT_LOG_VIEW permissions to ADMIN role
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'ADMIN'
AND p.permission_name IN ('SYSTEM_SETTINGS', 'AUDIT_LOG_VIEW');
