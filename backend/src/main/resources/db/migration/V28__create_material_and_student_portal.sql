-- V28: Create Material Management, Learning Progress, Class Sessions, Assignments enhancements & Support Tickets (MySQL 8)

-- 1. Material Categories
CREATE TABLE IF NOT EXISTS material_categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    color_hex VARCHAR(20) NOT NULL DEFAULT '#1e40af',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    updated_by BIGINT NULL
);

INSERT IGNORE INTO material_categories (name, description, color_hex, is_active) VALUES
('Lecture Notes', 'Class notes, handouts, and topic summaries', '#1e40af', TRUE),
('Presentations & Slides', 'Course slide decks and visual walkthroughs', '#0284c7', TRUE),
('Practice Sheets', 'Workbooks, lab exercises, and sample problems', '#0d9488', TRUE),
('Recorded Sessions', 'Video recordings of lectures and demonstrations', '#7c3aed', TRUE),
('Reference Guides', 'Quick-reference sheets, cheat sheets, and guides', '#d97706', TRUE);

-- 2. Course Materials
CREATE TABLE IF NOT EXISTS course_materials (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    category_id BIGINT NULL,
    course_id BIGINT NOT NULL,
    batch_id BIGINT NULL,
    subject VARCHAR(120) NULL,
    topic VARCHAR(150) NULL,
    material_type VARCHAR(30) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(150) NOT NULL,
    file_size BIGINT NOT NULL DEFAULT 0,
    version INT NOT NULL DEFAULT 1,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    available_from TIMESTAMP NULL,
    available_until TIMESTAMP NULL,
    view_count BIGINT NOT NULL DEFAULT 0,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    CONSTRAINT fk_cm_category FOREIGN KEY (category_id) REFERENCES material_categories (id) ON DELETE SET NULL,
    CONSTRAINT fk_cm_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE RESTRICT,
    CONSTRAINT fk_cm_batch FOREIGN KEY (batch_id) REFERENCES batches (id) ON DELETE SET NULL
);

CREATE INDEX idx_cm_course ON course_materials (course_id);
CREATE INDEX idx_cm_batch ON course_materials (batch_id);
CREATE INDEX idx_cm_type ON course_materials (material_type);
CREATE INDEX idx_cm_published ON course_materials (is_published, is_enabled, is_deleted);
CREATE INDEX idx_cm_created_at ON course_materials (created_at);

-- 3. Private Binary Content Store
CREATE TABLE IF NOT EXISTS material_file_contents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT NOT NULL,
    version INT NOT NULL DEFAULT 1,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(150) NOT NULL,
    file_size BIGINT NOT NULL,
    sha256_checksum VARCHAR(64) NOT NULL,
    file_data LONGBLOB NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mfc_material FOREIGN KEY (material_id) REFERENCES course_materials (id) ON DELETE CASCADE
);

CREATE INDEX idx_mfc_material_current ON material_file_contents (material_id, is_current);

-- 4. Material Access Rules
CREATE TABLE IF NOT EXISTS material_access (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT NOT NULL,
    access_scope VARCHAR(20) NOT NULL,
    batch_id BIGINT NULL,
    student_id BIGINT NULL,
    permission_type VARCHAR(15) NOT NULL DEFAULT 'GRANT',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    available_from TIMESTAMP NULL,
    available_until TIMESTAMP NULL,
    granted_by BIGINT NULL,
    notes VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ma_material FOREIGN KEY (material_id) REFERENCES course_materials (id) ON DELETE CASCADE,
    CONSTRAINT fk_ma_batch FOREIGN KEY (batch_id) REFERENCES batches (id) ON DELETE CASCADE,
    CONSTRAINT fk_ma_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
);

CREATE INDEX idx_ma_material ON material_access (material_id, is_active);
CREATE INDEX idx_ma_batch ON material_access (batch_id, is_active);
CREATE INDEX idx_ma_student ON material_access (student_id, is_active);

-- 5. Material View Logs
CREATE TABLE IF NOT EXISTS material_view_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    student_id BIGINT NULL,
    viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    duration_seconds INT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    access_source VARCHAR(30) NOT NULL DEFAULT 'WEB_VIEWER',
    ip_address VARCHAR(64) NULL,
    CONSTRAINT fk_mvl_material FOREIGN KEY (material_id) REFERENCES course_materials (id) ON DELETE CASCADE,
    CONSTRAINT fk_mvl_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_mvl_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE SET NULL
);

CREATE INDEX idx_mvl_material ON material_view_logs (material_id, viewed_at);
CREATE INDEX idx_mvl_student ON material_view_logs (student_id, viewed_at);

-- 6. Material Bookmarks
CREATE TABLE IF NOT EXISTS material_bookmarks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_material_bookmark UNIQUE (material_id, student_id),
    CONSTRAINT fk_mb_material FOREIGN KEY (material_id) REFERENCES course_materials (id) ON DELETE CASCADE,
    CONSTRAINT fk_mb_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
);

CREATE INDEX idx_mb_student ON material_bookmarks (student_id);

-- 7. Student Learning Progress per Material
CREATE TABLE IF NOT EXISTS material_learning_progress (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    progress_percent INT NOT NULL DEFAULT 0,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    last_viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    CONSTRAINT uk_material_learning_progress UNIQUE (material_id, student_id),
    CONSTRAINT fk_mlp_material FOREIGN KEY (material_id) REFERENCES course_materials (id) ON DELETE CASCADE,
    CONSTRAINT fk_mlp_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
);

CREATE INDEX idx_mlp_student ON material_learning_progress (student_id);

-- 8. Upcoming Batch Class Sessions
CREATE TABLE IF NOT EXISTS batch_class_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,
    batch_id BIGINT NOT NULL,
    topic VARCHAR(200) NOT NULL,
    description TEXT NULL,
    session_date DATE NOT NULL,
    start_time VARCHAR(20) NOT NULL,
    end_time VARCHAR(20) NOT NULL,
    trainer_name VARCHAR(100) NULL,
    meeting_url VARCHAR(500) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    CONSTRAINT fk_bcs_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
    CONSTRAINT fk_bcs_batch FOREIGN KEY (batch_id) REFERENCES batches (id) ON DELETE CASCADE
);

CREATE INDEX idx_bcs_batch_date ON batch_class_sessions (batch_id, session_date);

-- 9. Student Support Tickets & Replies
CREATE TABLE IF NOT EXISTS student_support_tickets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_number VARCHAR(40) NOT NULL UNIQUE,
    student_id BIGINT NOT NULL,
    category VARCHAR(40) NOT NULL DEFAULT 'DOUBT',
    subject VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    related_material_id BIGINT NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    resolved_by BIGINT NULL,
    resolved_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sst_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
    CONSTRAINT fk_sst_material FOREIGN KEY (related_material_id) REFERENCES course_materials (id) ON DELETE SET NULL,
    CONSTRAINT fk_sst_resolved_by FOREIGN KEY (resolved_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_sst_student ON student_support_tickets (student_id, status);
CREATE INDEX idx_sst_status ON student_support_tickets (status, created_at);

CREATE TABLE IF NOT EXISTS student_support_replies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    responder_user_id BIGINT NOT NULL,
    responder_role VARCHAR(30) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ssr_ticket FOREIGN KEY (ticket_id) REFERENCES student_support_tickets (id) ON DELETE CASCADE,
    CONSTRAINT fk_ssr_user FOREIGN KEY (responder_user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_ssr_ticket ON student_support_replies (ticket_id, created_at);

-- 10. Enhance existing assignments & assignment_submissions
ALTER TABLE assignments
    ADD COLUMN allow_submission BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE assignment_submissions
    ADD COLUMN submission_text TEXT NULL,
    ADD COLUMN submission_url VARCHAR(500) NULL,
    ADD COLUMN feedback TEXT NULL;

-- 11. Permissions & Role Mapping
INSERT INTO permissions (permission_name, description) VALUES
('MATERIAL_MANAGE', 'Full Super Admin control over course materials and access'),
('MATERIAL_VIEW', 'View assigned course materials in read-only browser viewer'),
('STUDENT_PORTAL_VIEW', 'Access student learning dashboard and progress overview'),
('STUDENT_SUPPORT_CREATE', 'Create and track student help & doubt support tickets'),
('SUPPORT_MANAGE', 'Manage and respond to student support tickets'),
('CLASS_SESSION_MANAGE', 'Schedule and manage live batch class sessions'),
('ASSIGNMENT_SUBMIT', 'Submit assigned coursework solutions')
ON DUPLICATE KEY UPDATE description = VALUES(description);

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name = 'SUPER_ADMIN'
AND p.permission_name IN (
    'MATERIAL_MANAGE', 'MATERIAL_VIEW', 'STUDENT_PORTAL_VIEW',
    'STUDENT_SUPPORT_CREATE', 'SUPPORT_MANAGE', 'CLASS_SESSION_MANAGE',
    'ASSIGNMENT_SUBMIT', 'ASSIGNMENT_VIEW', 'ASSIGNMENT_CREATE', 'ASSIGNMENT_UPDATE'
);

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name = 'STUDENT'
AND p.permission_name IN (
    'MATERIAL_VIEW', 'STUDENT_PORTAL_VIEW', 'STUDENT_SUPPORT_CREATE',
    'ASSIGNMENT_VIEW', 'ASSIGNMENT_SUBMIT', 'NOTIFICATION_VIEW', 'ANNOUNCEMENT_VIEW'
);

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.role_name IN ('ADMIN', 'TRAINER')
AND p.permission_name IN ('SUPPORT_MANAGE', 'CLASS_SESSION_MANAGE');

