-- V21: Add DASHBOARD_VIEW Permission and Map to Roles (PostgreSQL)

INSERT INTO permissions (permission_name, description) VALUES
('DASHBOARD_VIEW', 'View institute operational dashboard and analytics')
ON CONFLICT (permission_name) DO UPDATE SET description = EXCLUDED.description;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name IN ('SUPER_ADMIN', 'ADMIN', 'TRAINER', 'COUNSELLOR', 'ACCOUNTS', 'PLACEMENT', 'VIEWER')
AND p.permission_name = 'DASHBOARD_VIEW'
ON CONFLICT DO NOTHING;

