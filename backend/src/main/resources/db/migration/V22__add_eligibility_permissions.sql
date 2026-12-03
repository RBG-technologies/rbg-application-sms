-- V22: Add ELIGIBILITY_VIEW and ELIGIBILITY_EXPORT Permissions

INSERT INTO `permissions` (`permission_name`, `description`) VALUES
('ELIGIBILITY_VIEW', 'View student and cohort eligibility evaluations and decisions'),
('ELIGIBILITY_EXPORT', 'Export student and cohort eligibility reports to Excel')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- Map ELIGIBILITY_VIEW to SUPER_ADMIN, ADMIN, TRAINER, COUNSELLOR, ACCOUNTS, PLACEMENT, VIEWER
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER', 'COUNSELLOR', 'ACCOUNTS', 'PLACEMENT', 'VIEWER')
AND p.permission_name = 'ELIGIBILITY_VIEW';

-- Map ELIGIBILITY_EXPORT to SUPER_ADMIN, ADMIN, TRAINER, COUNSELLOR, ACCOUNTS
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r, `permissions` p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER', 'COUNSELLOR', 'ACCOUNTS')
AND p.permission_name = 'ELIGIBILITY_EXPORT';
