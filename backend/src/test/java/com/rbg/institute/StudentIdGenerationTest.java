package com.rbg.institute;

import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.service.StudentCodeGenerator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("dev")
class StudentIdGenerationTest {

    @Autowired
    private StudentCodeGenerator studentCodeGenerator;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CourseRepository courseRepository;

    private Batch batch76;
    private Batch batch77;

    @BeforeEach
    void setUp() {
        Course course = courseRepository.findByCourseName("ID Gen Test Course")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("ID Gen Test Course");
                    c.setDuration("6 Months");
                    c.setFee(new BigDecimal("45000.00"));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        batch76 = batchRepository.findByBatchNumber(7676)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(7676);
                    b.setBatchName("Test Batch 7676");
                    b.setCourse(course);
                    b.setStartDate(LocalDate.now());
                    b.setTiming("10:00 AM - 12:00 PM");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        batch77 = batchRepository.findByBatchNumber(7777)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(7777);
                    b.setBatchName("Test Batch 7777");
                    b.setCourse(course);
                    b.setStartDate(LocalDate.now());
                    b.setTiming("02:00 PM - 04:00 PM");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });
    }

    @Test
    @DisplayName("Should generate predictable sequential IDs per batch (RBG + Batch + 4-digit sequence)")
    void testSequentialIdGeneration() {
        String code1 = studentCodeGenerator.generateStudentCode(batch76);
        String code2 = studentCodeGenerator.generateStudentCode(batch76);
        String code3 = studentCodeGenerator.generateStudentCode(batch76);

        assertThat(code1).matches("^RBG7676\\d{4}$");
        assertThat(code2).matches("^RBG7676\\d{4}$");
        assertThat(code3).matches("^RBG7676\\d{4}$");

        // Parse sequences to verify strict incrementing
        int seq1 = Integer.parseInt(code1.replace("RBG7676", ""));
        int seq2 = Integer.parseInt(code2.replace("RBG7676", ""));
        int seq3 = Integer.parseInt(code3.replace("RBG7676", ""));

        assertThat(seq2).isEqualTo(seq1 + 1);
        assertThat(seq3).isEqualTo(seq2 + 1);

        // Batch 77 has its independent sequence
        String batch77Code1 = studentCodeGenerator.generateStudentCode(batch77);
        assertThat(batch77Code1).startsWith("RBG7777");
    }

    @Test
    @DisplayName("Concurrency test: 10 concurrent student code requests for same batch produce strictly unique IDs")
    void testConcurrentIdGeneration() throws Exception {
        int threadCount = 10;
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        List<Future<String>> futures = new ArrayList<>();

        for (int i = 0; i < threadCount; i++) {
            futures.add(executor.submit(() -> {
                startLatch.await(); // ensure all threads fire simultaneously
                return studentCodeGenerator.generateStudentCode(batch76);
            }));
        }

        // Fire all threads together
        startLatch.countDown();

        Set<String> generatedCodes = Collections.synchronizedSet(new HashSet<>());
        for (Future<String> future : futures) {
            String code = future.get(10, TimeUnit.SECONDS);
            generatedCodes.add(code);
        }

        executor.shutdown();

        // Verify zero duplicates occurred
        assertThat(generatedCodes).hasSize(threadCount);
        for (String code : generatedCodes) {
            assertThat(code).startsWith("RBG7676");
        }
    }
}
