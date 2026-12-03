-- V21: Add DASHBOARD_VIEW Permission and Map to Roles

INSERT INTO `permissions` (`permission_name`, `description`) VALUES
('DASHBOARD_VIEW', 'View institute operational dashboard and analytics')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- Map DASHBOARD_VIEW to SUPER_ADMIN (role_name = 'SUPER_ADMIN')
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'SUPER_ADMIN' AND p.permission_name = 'DASHBOARD_VIEW';

-- Map DASHBOARD_VIEW to ADMIN (role_name = 'ADMIN')
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name = 'ADMIN' AND p.permission_name = 'DASHBOARD_VIEW';

-- Map DASHBOARD_VIEW to Staff Roles: TRAINER, COUNSELLOR, ACCOUNTS, PLACEMENT, VIEWER
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('TRAINER', 'COUNSELLOR', 'ACCOUNTS', 'PLACEMENT', 'VIEWER')
AND p.permission_name = 'DASHBOARD_VIEW';
