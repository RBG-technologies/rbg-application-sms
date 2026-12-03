-- V22: Add ELIGIBILITY_VIEW and ELIGIBILITY_EXPORT Permissions (PostgreSQL)

INSERT INTO permissions (permission_name, description) VALUES
('ELIGIBILITY_VIEW', 'View student and cohort eligibility evaluations and decisions'),
('ELIGIBILITY_EXPORT', 'Export student and cohort eligibility reports to Excel')
ON CONFLICT (permission_name) DO UPDATE SET description = EXCLUDED.description;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER', 'COUNSELLOR', 'ACCOUNTS', 'PLACEMENT', 'VIEWER')
AND p.permission_name = 'ELIGIBILITY_VIEW'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER', 'COUNSELLOR', 'ACCOUNTS')
AND p.permission_name = 'ELIGIBILITY_EXPORT'
ON CONFLICT DO NOTHING;

