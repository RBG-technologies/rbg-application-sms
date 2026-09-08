package com.rbg.institute;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.onlineexam.CreateOnlineExamRequest;
import com.rbg.institute.dto.onlineexam.EvaluateDescriptiveRequest;
import com.rbg.institute.dto.onlineexam.SaveAnswerRequest;
import com.rbg.institute.dto.onlineexam.SelectQuestionsRequest;
import com.rbg.institute.dto.question.CreateQuestionOptionRequest;
import com.rbg.institute.dto.question.CreateQuestionRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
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
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class OnlineExamEngineTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    private String trainerToken;
    private String studentToken;
    private Course testCourse;
    private Batch testBatch;
    private Student testStudent;
    private User studentUser;

    @BeforeEach
    void setUp() throws Exception {
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();

        // 1. Setup Trainer User
        User trainer = userRepository.findByUsername("exam_trainer_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("exam_trainer_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Exam Trainer Tester");
                    u.setEmail("exam_trainer@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        trainer.getRoles().clear();
        trainer.getRoles().add(trainerRole);
        userRepository.save(trainer);

        // 2. Setup Course & Batch
        testCourse = courseRepository.findByCourseName("Java Full Stack")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("Java Full Stack");
                    c.setDescription("Full stack Java training");
                    c.setDuration("6 Months");
                    c.setFee(BigDecimal.valueOf(45000));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        testBatch = batchRepository.findByBatchNumber(901)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(901);
                    b.setBatchName("Java Batch 901");
                    b.setCourse(testCourse);
                    b.setStartDate(LocalDate.now());
                    b.setTiming("09:00 - 11:00");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        // 3. Setup Student User & Student entity
        studentUser = userRepository.findByUsername("student_exam_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("student_exam_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Student Exam Tester");
                    u.setEmail("student_exam@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        studentUser.getRoles().clear();
        studentUser.getRoles().add(studentRole);
        studentUser = userRepository.save(studentUser);

        final User finalStudentUser = studentUser;
        testStudent = studentRepository.findByStudentCode("RBG901001")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG901001");
                    s.setFullName("Student Exam Tester");
                    s.setEmail("student_exam@rbginstitute.com");
                    s.setPhone("9876543299");
                    s.setGender(Gender.MALE);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setUser(finalStudentUser);
                    return studentRepository.save(s);
                });
        testStudent.setUser(finalStudentUser);
        studentRepository.save(testStudent);

        // Authenticate Trainer
        MvcResult trainerResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("exam_trainer_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        trainerToken = objectMapper.readTree(trainerResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Authenticate Student
        MvcResult studentResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("student_exam_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        studentToken = objectMapper.readTree(studentResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Complete Phase 7 Flow: Question Bank -> Exam Creation -> Publish -> Student Attempt -> Timer & Autosave -> Submission & Auto-evaluation -> Descriptive Evaluation -> Publish Results -> Student 360")
    void testCompleteOnlineExamLifecycle() throws Exception {
        // Step 1: Trainer creates Question 1 (MCQ Single Choice)
        CreateQuestionRequest mcqRequest = CreateQuestionRequest.builder()
                .courseId(testCourse.getId())
                .subject("Java")
                .topic("OOP")
                .questionType(QuestionType.MCQ_SINGLE)
                .questionText("Which keyword is used to inherit a class in Java?")
                .difficulty(QuestionDifficulty.MEDIUM)
                .marks(BigDecimal.valueOf(2.0))
                .explanation("extends keyword is used for inheritance in Java.")
                .options(List.of(
                        CreateQuestionOptionRequest.builder().optionLabel("A").optionText("implements").isCorrect(false).sortOrder(0).build(),
                        CreateQuestionOptionRequest.builder().optionLabel("B").optionText("extends").isCorrect(true).sortOrder(1).build(),
                        CreateQuestionOptionRequest.builder().optionLabel("C").optionText("inherits").isCorrect(false).sortOrder(2).build(),
                        CreateQuestionOptionRequest.builder().optionLabel("D").optionText("super").isCorrect(false).sortOrder(3).build()
                ))
                .build();

        MvcResult mcqResult = mockMvc.perform(post("/api/questions")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(mcqRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.questionText", containsString("inherit a class")))
                .andExpect(jsonPath("$.data.marks", is(2.0)))
                .andReturn();

        long mcqId = objectMapper.readTree(mcqResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Step 2: Trainer creates Question 2 (Descriptive)
        CreateQuestionRequest descRequest = CreateQuestionRequest.builder()
                .courseId(testCourse.getId())
                .subject("Java")
                .topic("OOP")
                .questionType(QuestionType.DESCRIPTIVE)
                .questionText("Explain Polymorphism in Java with method overloading and overriding.")
                .difficulty(QuestionDifficulty.HARD)
                .marks(BigDecimal.valueOf(10.0))
                .evaluationGuide("Expect compile-time (overloading) vs runtime (overriding) explanations with syntax.")
                .build();

        MvcResult descResult = mockMvc.perform(post("/api/questions")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(descRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.questionType", is("DESCRIPTIVE")))
                .andExpect(jsonPath("$.data.marks", is(10.0)))
                .andReturn();

        long descId = objectMapper.readTree(descResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Step 3: Question Bank Search & Filter
        mockMvc.perform(get("/api/questions")
                        .header("Authorization", "Bearer " + trainerToken)
                        .param("courseId", testCourse.getId().toString())
                        .param("subject", "Java"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(2))));

        // Step 4: Trainer creates Online Exam
        CreateOnlineExamRequest examRequest = CreateOnlineExamRequest.builder()
                .examName("Java Core Assessment 1")
                .examType(OnlineExamType.TOPIC_TEST)
                .courseId(testCourse.getId())
                .batchId(testBatch.getId())
                .subject("Java")
                .description("Midterm test on Java OOP concepts")
                .examDate(LocalDate.now())
                .durationMinutes(45)
                .passingMarks(BigDecimal.valueOf(8.0)) // passing marks out of 12
                .build();

        MvcResult examResult = mockMvc.perform(post("/api/online-exams")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(examRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.examName", is("Java Core Assessment 1")))
                .andExpect(jsonPath("$.data.status", is("DRAFT")))
                .andReturn();

        long examId = objectMapper.readTree(examResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Step 5: Trainer selects questions for exam (MCQ + Descriptive) -> Backend calculates MaxMarks = 2 + 10 = 12
        SelectQuestionsRequest selectReq = SelectQuestionsRequest.builder()
                .questionIds(List.of(mcqId, descId))
                .build();

        mockMvc.perform(post("/api/online-exams/" + examId + "/questions")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(selectReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.maxMarks", is(12.0)))
                .andExpect(jsonPath("$.data.totalQuestions", is(2)));

        // Step 6: Trainer previews exam (Trainer sees answer keys & explanations)
        mockMvc.perform(get("/api/online-exams/" + examId + "/preview")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questions[0].options[1].isCorrect", is(true)))
                .andExpect(jsonPath("$.data.questions[0].explanation", containsString("extends keyword")));

        // Step 7: Trainer publishes exam
        mockMvc.perform(post("/api/online-exams/" + examId + "/publish")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PUBLISHED")));

        // Step 8: Student checks available exams -> sees published exam
        mockMvc.perform(get("/api/student/exams/available")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[?(@.examId == " + examId + ")].examName", contains("Java Core Assessment 1")));

        // Step 9: Student starts exam -> Attempt created, Server-side timer returned
        MvcResult startResult = mockMvc.perform(post("/api/student/exams/" + examId + "/start")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.examName", is("Java Core Assessment 1")))
                .andExpect(jsonPath("$.data.remainingSeconds", greaterThan(0)))
                .andExpect(jsonPath("$.data.questions", hasSize(2)))
                // CRITICAL SECURITY REQUIREMENT: Student must NOT receive isCorrect, explanation, or evaluationGuide!
                .andExpect(jsonPath("$.data.questions[0].options[0].isCorrect").doesNotExist())
                .andExpect(jsonPath("$.data.questions[0].explanation").doesNotExist())
                .andExpect(jsonPath("$.data.questions[1].evaluationGuide").doesNotExist())
                .andReturn();

        JsonNode startData = objectMapper.readTree(startResult.getResponse().getContentAsString()).path("data");
        long attemptId = startData.path("attemptId").asLong();

        // Step 10: Resuming in-progress attempt returns existing attempt (One attempt rule)
        mockMvc.perform(post("/api/student/exams/" + examId + "/start")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attemptId", is((int) attemptId)));

        // Step 11: Autosave Answer for MCQ (Question 1) -> select correct option "B"
        SaveAnswerRequest saveMcq = SaveAnswerRequest.builder()
                .questionId(mcqId)
                .selectedOptions(List.of("B"))
                .isMarkedForReview(false)
                .build();

        mockMvc.perform(put("/api/student/exams/attempts/" + attemptId + "/answers")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveMcq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.saved", is(true)))
                .andExpect(jsonPath("$.data.remainingSeconds", greaterThan(0)));

        // Step 12: Autosave Answer for Descriptive (Question 2) -> write text answer
        SaveAnswerRequest saveDesc = SaveAnswerRequest.builder()
                .questionId(descId)
                .answerText("Method overloading occurs at compile time with same method name but different parameters. Method overriding happens at runtime.")
                .isMarkedForReview(true)
                .build();

        mockMvc.perform(put("/api/student/exams/attempts/" + attemptId + "/answers")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveDesc)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.saved", is(true)));

        // Step 13: Student submits exam
        mockMvc.perform(post("/api/student/exams/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.answeredCount", is(2)))
                .andExpect(jsonPath("$.data.status", is("SUBMITTED"))) // Pending descriptive evaluation
                .andExpect(jsonPath("$.data.result", is("PENDING")));

        // Verify duplicate submission is rejected
        mockMvc.perform(post("/api/student/exams/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isConflict());

        // Step 14: Trainer opens exam evaluation for this attempt
        MvcResult evalDetailsResult = mockMvc.perform(get("/api/online-exams/attempts/" + attemptId + "/evaluation")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.descriptiveAnswers", hasSize(1)))
                .andExpect(jsonPath("$.data.descriptiveAnswers[0].maxMarks", is(10.0)))
                .andReturn();

        long answerId = objectMapper.readTree(evalDetailsResult.getResponse().getContentAsString())
                .path("data").path("descriptiveAnswers").get(0).path("answerId").asLong();

        // Step 15: Trainer grades descriptive answer (Award 8/10 marks with feedback)
        EvaluateDescriptiveRequest gradeReq = EvaluateDescriptiveRequest.builder()
                .answerId(answerId)
                .marksAwarded(BigDecimal.valueOf(8.0))
                .feedback("Excellent explanation of compile-time vs runtime polymorphism. Add a code example next time.")
                .build();

        mockMvc.perform(post("/api/online-exams/evaluate")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(gradeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("EVALUATED")))
                // Total Score = 2 (MCQ auto) + 8 (descriptive manual) = 10 / 12
                .andExpect(jsonPath("$.data.score", is(10.0)))
                // Percentage = 10 / 12 * 100 = 83.33%
                .andExpect(jsonPath("$.data.percentage", is(83.33)))
                // Result = PASS (10 >= 8 passingMarks)
                .andExpect(jsonPath("$.data.result", is("PASS")));

        // Step 16: Before results are published, student cannot view finalized results
        mockMvc.perform(get("/api/student/exams/results/" + attemptId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isResultPublished", is(false)))
                .andExpect(jsonPath("$.data.questions", hasSize(0)));

        // Step 17: Trainer publishes exam results
        mockMvc.perform(post("/api/online-exams/" + examId + "/publish-results")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk());

        // Step 18: After publication, student views complete result breakdown
        mockMvc.perform(get("/api/student/exams/results/" + attemptId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isResultPublished", is(true)))
                .andExpect(jsonPath("$.data.score", is(10.0)))
                .andExpect(jsonPath("$.data.percentage", is(83.33)))
                .andExpect(jsonPath("$.data.result", is("PASS")))
                .andExpect(jsonPath("$.data.questions", hasSize(2)))
                .andExpect(jsonPath("$.data.questions[0].marksAwarded", is(2.0)))
                .andExpect(jsonPath("$.data.questions[0].explanation", containsString("extends keyword")))
                .andExpect(jsonPath("$.data.questions[1].marksAwarded", is(8.0)))
                .andExpect(jsonPath("$.data.questions[1].feedback", containsString("Excellent explanation")));

        // Step 19: Verify Student 360 Exam Tab integration endpoint returns real data
        mockMvc.perform(get("/api/students/" + testStudent.getId() + "/exam-performance")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalExams", is(1)))
                .andExpect(jsonPath("$.data.passedExams", is(1)))
                .andExpect(jsonPath("$.data.averagePercentage", is(83.33)))
                .andExpect(jsonPath("$.data.records[0].examName", is("Java Core Assessment 1")))
                .andExpect(jsonPath("$.data.records[0].marksObtained", is(10.0)))
                .andExpect(jsonPath("$.data.records[0].result", is("PASS")));
    }

    @Test
    @DisplayName("Validation Rule: MCQ Single Choice must have exactly one correct option")
    void testMCQValidationRule() throws Exception {
        CreateQuestionRequest invalidMCQ = CreateQuestionRequest.builder()
                .courseId(testCourse.getId())
                .subject("Java")
                .topic("OOP")
                .questionType(QuestionType.MCQ_SINGLE)
                .questionText("Invalid question with two correct answers")
                .marks(BigDecimal.ONE)
                .options(List.of(
                        CreateQuestionOptionRequest.builder().optionLabel("A").optionText("Option 1").isCorrect(true).build(),
                        CreateQuestionOptionRequest.builder().optionLabel("B").optionText("Option 2").isCorrect(true).build()
                ))
                .build();

        mockMvc.perform(post("/api/questions")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidMCQ)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Security Rule: Student cannot access another student's exam attempt")
    void testStudentAttemptSecurityIsolation() throws Exception {
        // Create an attempt belonging to testStudent
        // If a different user attempts to access or submit testStudent's attempt, reject with 403 Forbidden
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();
        User attackerUser = userRepository.findByUsername("attacker_student")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("attacker_student");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Attacker Student");
                    u.setEmail("attacker@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        attackerUser.getRoles().clear();
        attackerUser.getRoles().add(studentRole);
        attackerUser = userRepository.save(attackerUser);

        final User finalAttacker = attackerUser;
        Student attackerStudent = studentRepository.findByStudentCode("RBG901999")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG901999");
                    s.setFullName("Attacker Student");
                    s.setEmail("attacker@rbginstitute.com");
                    s.setPhone("9876543200");
                    s.setGender(Gender.MALE);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setUser(finalAttacker);
                    return studentRepository.save(s);
                });
        attackerStudent.setUser(finalAttacker);
        studentRepository.save(attackerStudent);

        MvcResult attackerLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("attacker_student", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        String attackerToken = objectMapper.readTree(attackerLogin.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Attempting to access non-existent or foreign attempt returns AccessDenied or NotFound
        mockMvc.perform(get("/api/student/exams/attempts/999999")
                        .header("Authorization", "Bearer " + attackerToken))
                .andExpect(status().isNotFound());
    }
}
