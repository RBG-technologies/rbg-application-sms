package com.rbg.institute;

import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.SystemSetting;
import com.rbg.institute.repository.PermissionRepository;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.repository.SystemSettingRepository;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("dev")
@Transactional
class DatabaseFoundationTest {

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private Flyway flyway;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PermissionRepository permissionRepository;

    @Autowired
    private SystemSettingRepository systemSettingRepository;

    @Test
    @DisplayName("Verify MySQL Database Connection is active")
    void testDatabaseConnection() throws SQLException {
        assertNotNull(dataSource, "DataSource bean should not be null");
        try (Connection connection = dataSource.getConnection()) {
            assertNotNull(connection, "Active database connection should be obtained");
            assertFalse(connection.isClosed(), "Connection should be open");
            String catalog = connection.getCatalog();
            assertTrue("rbg_technologies".equalsIgnoreCase(catalog), 
                "Connected database should be rbg_technologies but was: " + catalog);
        }
    }

    @Test
    @DisplayName("Verify Flyway migrations applied successfully")
    void testFlywayMigrationsApplied() {
        assertNotNull(flyway, "Flyway bean should not be null");
        var migrationInfo = flyway.info().all();
        assertTrue(migrationInfo.length >= 14, "At least 14 Flyway migrations should be registered");
        
        Integer tableCount = jdbcTemplate.queryForObject(
            "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'rbg_technologies'", 
            Integer.class
        );
        assertNotNull(tableCount);
        assertTrue(tableCount >= 20, "At least 20 tables should exist in rbg_technologies schema");
    }

    @Test
    @DisplayName("Verify seeded Roles exist in database")
    void testSeededRoles() {
        Optional<Role> superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN");
        assertTrue(superAdminRole.isPresent(), "SUPER_ADMIN role must be present in database");
        assertFalse(superAdminRole.get().getPermissions().isEmpty(), 
            "SUPER_ADMIN should have permissions mapped");

        assertTrue(roleRepository.existsByRoleName("TRAINER"), "TRAINER role must exist");
        assertTrue(roleRepository.existsByRoleName("ACCOUNTS"), "ACCOUNTS role must exist");
        assertTrue(roleRepository.existsByRoleName("PLACEMENT"), "PLACEMENT role must exist");
    }

    @Test
    @DisplayName("Verify seeded Permissions exist in database")
    void testSeededPermissions() {
        assertTrue(permissionRepository.existsByPermissionName("STUDENT_VIEW"), "STUDENT_VIEW permission must exist");
        assertTrue(permissionRepository.existsByPermissionName("STUDENT_CREATE"), "STUDENT_CREATE permission must exist");
        assertTrue(permissionRepository.existsByPermissionName("BATCH_CREATE"), "BATCH_CREATE permission must exist");
        assertTrue(permissionRepository.existsByPermissionName("ATTENDANCE_CREATE"), "ATTENDANCE_CREATE permission must exist");
    }

    @Test
    @DisplayName("Verify configurable System Settings seeded")
    void testSystemSettings() {
        Optional<SystemSetting> attendanceSetting = systemSettingRepository.findBySettingKey("attendance.minimum_percentage");
        assertTrue(attendanceSetting.isPresent(), "attendance.minimum_percentage setting must exist");
        assertEquals("75", attendanceSetting.get().getSettingValue(), "Attendance minimum percentage should be 75");

        Optional<SystemSetting> examSetting = systemSettingRepository.findBySettingKey("exam.minimum_percentage");
        assertTrue(examSetting.isPresent(), "exam.minimum_percentage setting must exist");
        assertEquals("70", examSetting.get().getSettingValue(), "Exam minimum percentage should be 70");
    }

    @Test
    @DisplayName("Verify rejection of duplicate username")
    void testDuplicateUsernameRejected() {
        jdbcTemplate.update(
            "INSERT INTO users (username, password_hash, full_name, email, active) VALUES (?, ?, ?, ?, ?)",
            "test_user_unique", "$2a$10$dummyhash", "First User", "first@example.com", true
        );
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> {
            jdbcTemplate.update(
                "INSERT INTO users (username, password_hash, full_name, email, active) VALUES (?, ?, ?, ?, ?)",
                "test_user_unique", "$2a$10$dummyhash", "Second User", "second@example.com", true
            );
        });
    }

    @Test
    @DisplayName("Verify rejection of duplicate batch number")
    void testDuplicateBatchNumberRejected() {
        Long courseId = jdbcTemplate.queryForObject("SELECT id FROM courses LIMIT 1", Long.class);
        jdbcTemplate.update(
            "INSERT INTO batches (batch_number, batch_name, course_id, start_date, timing, status) VALUES (?, ?, ?, ?, ?, ?)",
            9999, "Batch 9999 A", courseId, "2026-01-01", "10:00 AM", "ACTIVE"
        );
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> {
            jdbcTemplate.update(
                "INSERT INTO batches (batch_number, batch_name, course_id, start_date, timing, status) VALUES (?, ?, ?, ?, ?, ?)",
                9999, "Batch 9999 B", courseId, "2026-01-01", "10:00 AM", "ACTIVE"
            );
        });
    }

    @Test
    @DisplayName("Verify rejection of duplicate student code")
    void testDuplicateStudentCodeRejected() {
        Long courseId = jdbcTemplate.queryForObject("SELECT id FROM courses LIMIT 1", Long.class);
        jdbcTemplate.update(
            "INSERT INTO batches (batch_number, batch_name, course_id, start_date, timing, status) VALUES (8888, 'Batch 8888', ?, '2026-01-01', '10 AM', 'ACTIVE')",
            courseId
        );
        Long actualBatchId = jdbcTemplate.queryForObject("SELECT id FROM batches WHERE batch_number = 8888", Long.class);

        jdbcTemplate.update(
            "INSERT INTO students (student_code, full_name, phone, email, gender, experience_type, batch_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            "RBG880001", "Student One", "9000000001", "s1@example.com", "MALE", "FRESHER", actualBatchId, "ACTIVE"
        );

        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> {
            jdbcTemplate.update(
                "INSERT INTO students (student_code, full_name, phone, email, gender, experience_type, batch_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                "RBG880001", "Student Two", "9000000002", "s2@example.com", "FEMALE", "FRESHER", actualBatchId, "ACTIVE"
            );
        });
    }

    @Test
    @DisplayName("Verify rejection of duplicate attendance for same student and date")
    void testDuplicateAttendanceRejected() {
        jdbcTemplate.update("DELETE FROM attendance WHERE student_id IN (SELECT id FROM students WHERE student_code = 'RBG770099')");
        jdbcTemplate.update("DELETE FROM students WHERE student_code = 'RBG770099'");
        jdbcTemplate.update("DELETE FROM batches WHERE batch_number = 7777");

        Long courseId = jdbcTemplate.queryForObject("SELECT id FROM courses LIMIT 1", Long.class);
        jdbcTemplate.update(
            "INSERT INTO batches (batch_number, batch_name, course_id, start_date, timing, status) VALUES (7777, 'Batch 7777', ?, '2026-01-01', '10 AM', 'ACTIVE')",
            courseId
        );
        Long batchId = jdbcTemplate.queryForObject("SELECT id FROM batches WHERE batch_number = 7777", Long.class);

        jdbcTemplate.update(
            "INSERT INTO students (student_code, full_name, phone, email, gender, experience_type, batch_id, status) VALUES ('RBG770099', 'Attendance Test', '9000000003', 'att@example.com', 'MALE', 'FRESHER', ?, 'ACTIVE')",
            batchId
        );
        Long studentId = jdbcTemplate.queryForObject("SELECT id FROM students WHERE student_code = 'RBG770099'", Long.class);

        jdbcTemplate.update(
            "INSERT INTO attendance (student_id, attendance_date, status) VALUES (?, '2026-03-01', 'PRESENT')",
            studentId
        );

        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> {
            jdbcTemplate.update(
                "INSERT INTO attendance (student_id, attendance_date, status) VALUES (?, '2026-03-01', 'ABSENT')",
                studentId
            );
        });
    }
}
