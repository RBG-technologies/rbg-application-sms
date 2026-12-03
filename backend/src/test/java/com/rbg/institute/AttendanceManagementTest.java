package com.rbg.institute;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.attendance.AttendanceItemRequest;
import com.rbg.institute.dto.attendance.BulkAttendanceRequest;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.holiday.CreateHolidayRequest;
import com.rbg.institute.dto.jobguarantee.EnrollStudentsRequest;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.JobGuaranteeEnrollmentRepository;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.HashSet;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class AttendanceManagementTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private JobGuaranteeEnrollmentRepository jobGuaranteeEnrollmentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String trainerToken;
    private String viewerToken;

    private Course qaCourse;
    private Course javaCourse;
    private Batch batch76;
    private Batch batch77;
    private Student studentRahul;
    private Student studentPriya;
    private Student studentArun;

    @BeforeEach
    void setUp() throws Exception {
        jobGuaranteeEnrollmentRepository.deleteAll();

        // 1. Setup Admin user
        Role adminRole = roleRepository.findByRoleName("ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();
        Role viewerRole = roleRepository.findByRoleName("VIEWER").orElseThrow();

        User admin = userRepository.findByUsername("attendance_admin").orElseGet(() -> {
            User u = new User();
            u.setUsername("attendance_admin");
            u.setPasswordHash(passwordEncoder.encode("Admin@123"));
            u.setEmail("attendance_admin@rbg.com");
            u.setFullName("Attendance Admin");
            u.setActive(true);
            u.setRoles(new HashSet<>(List.of(adminRole)));
            return userRepository.save(u);
        });

        User trainer = userRepository.findByUsername("attendance_trainer").orElseGet(() -> {
            User u = new User();
            u.setUsername("attendance_trainer");
            u.setPasswordHash(passwordEncoder.encode("Trainer@123"));
            u.setEmail("attendance_trainer@rbg.com");
            u.setFullName("Attendance Trainer");
            u.setActive(true);
            u.setRoles(new HashSet<>(List.of(trainerRole)));
            return userRepository.save(u);
        });

        User viewer = userRepository.findByUsername("attendance_viewer").orElseGet(() -> {
            User u = new User();
            u.setUsername("attendance_viewer");
            u.setPasswordHash(passwordEncoder.encode("Viewer@123"));
            u.setEmail("attendance_viewer@rbg.com");
            u.setFullName("Attendance Viewer");
            u.setActive(true);
            u.setRoles(new HashSet<>(List.of(viewerRole)));
            return userRepository.save(u);
        });

        adminToken = obtainToken("attendance_admin", "Admin@123");
        trainerToken = obtainToken("attendance_trainer", "Trainer@123");
        viewerToken = obtainToken("attendance_viewer", "Viewer@123");

        // 2. Setup courses
        qaCourse = courseRepository.findByCourseName("QA Automation").orElseGet(() -> {
            Course c = new Course();
            c.setCourseName("QA Automation");
            c.setDescription("Quality Assurance Automation Testing");
            c.setDuration("4 months");
            c.setFee(BigDecimal.valueOf(25000));
            c.setActive(true);
            return courseRepository.save(c);
        });

        javaCourse = courseRepository.findByCourseName("Java Full Stack").orElseGet(() -> {
            Course c = new Course();
            c.setCourseName("Java Full Stack");
            c.setDescription("Full Stack Java Development");
            c.setDuration("6 months");
            c.setFee(BigDecimal.valueOf(35000));
            c.setActive(true);
            return courseRepository.save(c);
        });

        // 3. Setup Batches
        batch76 = batchRepository.findByBatchNumber(76).orElseGet(() -> {
            Batch b = new Batch();
            b.setBatchNumber(76);
            b.setBatchName("QA Batch 76");
            b.setCourse(qaCourse);
            b.setStartDate(LocalDate.of(2026, 1, 15));
            b.setTiming("09:00 AM - 11:00 AM");
            b.setStatus(BatchStatus.ACTIVE);
            return batchRepository.save(b);
        });
        batch76.setCourse(qaCourse);
        batch76 = batchRepository.save(batch76);

        batch77 = batchRepository.findByBatchNumber(77).orElseGet(() -> {
            Batch b = new Batch();
            b.setBatchNumber(77);
            b.setBatchName("Java Batch 77");
            b.setCourse(javaCourse);
            b.setStartDate(LocalDate.of(2026, 2, 1));
            b.setTiming("11:00 AM - 01:00 PM");
            b.setStatus(BatchStatus.ACTIVE);
            return batchRepository.save(b);
        });
        batch77.setCourse(javaCourse);
        batch77 = batchRepository.save(batch77);

        // 4. Setup Students
        studentRahul = studentRepository.findByStudentCode("RBG760001").orElseGet(() -> {
            Student s = new Student();
            s.setStudentCode("RBG760001");
            s.setFullName("Rahul Sharma");
            s.setPhone("9988776655");
            s.setEmail("rahul.attendance@example.com");
            s.setGender(Gender.MALE);
            s.setExperienceType(ExperienceType.FRESHER);
            s.setBatch(batch76);
            s.setStatus(StudentStatus.ACTIVE);
            s.setJobGuarantee(false);
            return studentRepository.save(s);
        });
        studentRahul.setBatch(batch76);
        studentRahul.setPhone("9988776655");
        studentRahul.setEmail("rahul.attendance@example.com");
        studentRahul = studentRepository.save(studentRahul);

        studentPriya = studentRepository.findByStudentCode("RBG760002").orElseGet(() -> {
            Student s = new Student();
            s.setStudentCode("RBG760002");
            s.setFullName("Priya Patel");
            s.setPhone("9876543211");
            s.setEmail("priya.patel@example.com");
            s.setGender(Gender.FEMALE);
            s.setExperienceType(ExperienceType.FRESHER);
            s.setBatch(batch76);
            s.setStatus(StudentStatus.ACTIVE);
            s.setJobGuarantee(false);
            return studentRepository.save(s);
        });

        studentArun = studentRepository.findByStudentCode("RBG770001").orElseGet(() -> {
            Student s = new Student();
            s.setStudentCode("RBG770001");
            s.setFullName("Arun Kumar");
            s.setPhone("9876543212");
            s.setEmail("arun.kumar@example.com");
            s.setGender(Gender.MALE);
            s.setExperienceType(ExperienceType.EXPERIENCED);
            s.setBatch(batch77);
            s.setStatus(StudentStatus.ACTIVE);
            s.setJobGuarantee(false);
            return studentRepository.save(s);
        });
    }

    private String obtainToken(String username, String password) throws Exception {
        LoginRequest loginRequest = new LoginRequest(username, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    private LocalDate getNextWeekday() {
        LocalDate d = LocalDate.of(2026, 9, 8); // Tuesday
        if (d.getDayOfWeek() == DayOfWeek.SUNDAY) {
            d = d.plusDays(1);
        }
        return d;
    }

    @Test
    @DisplayName("Main Course Attendance: Bulk Save and Idempotent Edit")
    void testSaveAndEditBulkAttendanceMainCourse() throws Exception {
        LocalDate date = getNextWeekday();

        BulkAttendanceRequest request = BulkAttendanceRequest.builder()
                .attendanceDate(date)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.PRESENT).remarks("Good").build(),
                        AttendanceItemRequest.builder().studentId(studentPriya.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();

        // 1. First Save
        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(2)));

        // 2. Fetch records and verify saved status
        mockMvc.perform(get("/api/attendance/batch/" + batch76.getId())
                        .header("Authorization", "Bearer " + trainerToken)
                        .param("date", date.toString())
                        .param("programType", "MAIN_COURSE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].status").value("PRESENT"));

        // 3. Edit one student to ABSENT (idempotent update)
        BulkAttendanceRequest editRequest = BulkAttendanceRequest.builder()
                .attendanceDate(date)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.ABSENT).remarks("Sick leave").build(),
                        AttendanceItemRequest.builder().studentId(studentPriya.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();

        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(editRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 4. Verify updated status
        mockMvc.perform(get("/api/attendance/batch/" + batch76.getId())
                        .header("Authorization", "Bearer " + trainerToken)
                        .param("date", date.toString())
                        .param("programType", "MAIN_COURSE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.studentCode == 'RBG760001')].status").value("ABSENT"))
                .andExpect(jsonPath("$.data[?(@.studentCode == 'RBG760002')].status").value("PRESENT"));
    }

    @Test
    @DisplayName("Validation: Student Not in Batch is Rejected for Main Course Attendance")
    void testBulkAttendanceValidation_WrongBatchRejected() throws Exception {
        LocalDate date = getNextWeekday();

        // studentArun belongs to Batch 77, cannot be recorded in Batch 76
        BulkAttendanceRequest invalidRequest = BulkAttendanceRequest.builder()
                .attendanceDate(date)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentArun.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();

        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message", containsString("does not belong to batch")));
    }

    @Test
    @DisplayName("Job Guarantee: Student Enrollment and Duplicate Prevention")
    void testJobGuaranteeStudentEnrollmentAndDuplicatePrevention() throws Exception {
        // Enroll Rahul into Job Guarantee
        EnrollStudentsRequest enrollReq = EnrollStudentsRequest.builder()
                .studentIds(List.of(studentRahul.getId()))
                .enrollmentDate(LocalDate.now())
                .startDate(LocalDate.now())
                .remarks("Enrolled in Job Guarantee")
                .build();

        mockMvc.perform(post("/api/job-guarantee/enrollments")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(enrollReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].studentCode").value("RBG760001"))
                .andExpect(jsonPath("$.data[0].courseName").value("QA Automation"))
                .andExpect(jsonPath("$.data[0].batchNumber").value(76));

        // Verify Student record unchanged (same student ID, course, and batch)
        Student rahulAfter = studentRepository.findById(studentRahul.getId()).orElseThrow();
        assertEquals("RBG760001", rahulAfter.getStudentCode());
        assertEquals(batch76.getId(), rahulAfter.getBatch().getId());
        assertTrue(rahulAfter.getJobGuarantee());

        // Try enrolling Rahul again: must return 409 Conflict
        mockMvc.perform(post("/api/job-guarantee/enrollments")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(enrollReq)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message", containsString("already enrolled in Job Guarantee")));
    }

    @Test
    @DisplayName("Job Guarantee: Multi-Course Students can have JG Attendance Marked")
    void testJobGuaranteeAttendance_MultiCourseStudents() throws Exception {
        // 1. Enroll Rahul (QA, Batch 76) and Arun (Java, Batch 77) into Job Guarantee
        EnrollStudentsRequest enrollReq = EnrollStudentsRequest.builder()
                .studentIds(List.of(studentRahul.getId(), studentArun.getId()))
                .enrollmentDate(LocalDate.now())
                .startDate(LocalDate.now())
                .build();

        mockMvc.perform(post("/api/job-guarantee/enrollments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(enrollReq)))
                .andExpect(status().isCreated());

        // 2. Fetch JG attendance list for next weekday: Rahul and Arun must appear, Priya must NOT appear
        LocalDate date = getNextWeekday();

        mockMvc.perform(get("/api/attendance/job-guarantee")
                        .header("Authorization", "Bearer " + trainerToken)
                        .param("date", date.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[?(@.studentCode == 'RBG760001')].courseName").value("QA Automation"))
                .andExpect(jsonPath("$.data[?(@.studentCode == 'RBG770001')].courseName").value("Java Full Stack"));

        // 3. Mark JG Attendance
        BulkAttendanceRequest jgAttendanceReq = BulkAttendanceRequest.builder()
                .attendanceDate(date)
                .programType(ProgramType.JOB_GUARANTEE)
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.PRESENT).build(),
                        AttendanceItemRequest.builder().studentId(studentArun.getId()).status(AttendanceStatus.ABSENT).build()
                ))
                .build();

        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(jgAttendanceReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));
    }

    @Test
    @DisplayName("Job Guarantee: Non-enrolled student cannot have JG Attendance Marked")
    void testJobGuaranteeAttendance_NonEnrolledRejected() throws Exception {
        LocalDate date = getNextWeekday();

        // Priya is NOT enrolled in Job Guarantee
        BulkAttendanceRequest req = BulkAttendanceRequest.builder()
                .attendanceDate(date)
                .programType(ProgramType.JOB_GUARANTEE)
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentPriya.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();

        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("not actively enrolled in Job Guarantee")));
    }

    @Test
    @DisplayName("Sunday Handling: Sunday identified as non-class day unless overridden")
    void testSundayHandling_CannotMarkUnlessOverridden() throws Exception {
        LocalDate nextSunday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.SUNDAY));

        // 1. Day status check confirms Sunday
        mockMvc.perform(get("/api/attendance/day-status")
                        .header("Authorization", "Bearer " + trainerToken)
                        .param("date", nextSunday.toString())
                        .param("programType", "MAIN_COURSE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isSunday").value(true))
                .andExpect(jsonPath("$.data.canMarkAttendance").value(false));

        // 2. Marking attendance directly on Sunday fails
        BulkAttendanceRequest req = BulkAttendanceRequest.builder()
                .attendanceDate(nextSunday)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();

        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Cannot mark attendance")));

        // 3. Admin creates a SUNDAY_OVERRIDE
        CreateHolidayRequest overrideReq = CreateHolidayRequest.builder()
                .holidayDate(nextSunday)
                .holidayName("Special Weekend Workshop")
                .dayType(CalendarDayType.SUNDAY_OVERRIDE)
                .build();

        mockMvc.perform(post("/api/holidays")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overrideReq)))
                .andExpect(status().isCreated());

        // 4. Marking attendance on Sunday now succeeds
        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Attendance Percentage: PRESENT / (PRESENT + ABSENT) * 100 with LEAVE excluded")
    void testAttendancePercentageCalculation() throws Exception {
        LocalDate d1 = LocalDate.of(2026, 9, 1); // Tue
        LocalDate d2 = LocalDate.of(2026, 9, 2); // Wed
        LocalDate d3 = LocalDate.of(2026, 9, 3); // Thu

        // d1: Rahul = PRESENT
        BulkAttendanceRequest req1 = BulkAttendanceRequest.builder()
                .attendanceDate(d1)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();
        mockMvc.perform(post("/api/attendance/bulk").header("Authorization", "Bearer " + trainerToken).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(req1))).andExpect(status().isOk());

        // d2: Rahul = ABSENT
        BulkAttendanceRequest req2 = BulkAttendanceRequest.builder()
                .attendanceDate(d2)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.ABSENT).build()
                ))
                .build();
        mockMvc.perform(post("/api/attendance/bulk").header("Authorization", "Bearer " + trainerToken).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(req2))).andExpect(status().isOk());

        // d3: Rahul = LEAVE
        BulkAttendanceRequest req3 = BulkAttendanceRequest.builder()
                .attendanceDate(d3)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.LEAVE).build()
                ))
                .build();
        mockMvc.perform(post("/api/attendance/bulk").header("Authorization", "Bearer " + trainerToken).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(req3))).andExpect(status().isOk());

        // Check student attendance summary:
        // Present = 1, Absent = 1, Leave = 1
        // % = 1 / (1 + 1) * 100 = 50.0%
        mockMvc.perform(get("/api/attendance/student/" + studentRahul.getId() + "/summary")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.present").value(1))
                .andExpect(jsonPath("$.data.absent").value(1))
                .andExpect(jsonPath("$.data.leave").value(1))
                .andExpect(jsonPath("$.data.attendancePercentage").value(50.0));
    }

    @Test
    @DisplayName("Monthly Matrix: Days and student attendance statuses correctly mapped")
    void testMonthlyMatrix() throws Exception {
        mockMvc.perform(get("/api/attendance/monthly-matrix")
                        .header("Authorization", "Bearer " + trainerToken)
                        .param("year", "2026")
                        .param("month", "9")
                        .param("programType", "MAIN_COURSE")
                        .param("batchId", batch76.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.year").value(2026))
                .andExpect(jsonPath("$.data.month").value(9))
                .andExpect(jsonPath("$.data.daysInMonth").value(30))
                .andExpect(jsonPath("$.data.days", hasSize(30)))
                .andExpect(jsonPath("$.data.students", hasSize(2)));
    }

    @Test
    @DisplayName("Permissions: Unauthorized user cannot mark attendance")
    void testPermissions_UnauthorizedGets403() throws Exception {
        LocalDate date = getNextWeekday();

        BulkAttendanceRequest request = BulkAttendanceRequest.builder()
                .attendanceDate(date)
                .programType(ProgramType.MAIN_COURSE)
                .batchId(batch76.getId())
                .records(List.of(
                        AttendanceItemRequest.builder().studentId(studentRahul.getId()).status(AttendanceStatus.PRESENT).build()
                ))
                .build();

        // VIEWER role does NOT have ATTENDANCE_CREATE permission
        mockMvc.perform(post("/api/attendance/bulk")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }
}
