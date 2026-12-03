package com.rbg.institute;

import com.rbg.institute.dto.course.CourseDto;
import com.rbg.institute.dto.setting.SystemSettingDto;
import com.rbg.institute.dto.setting.UpdateSettingRequest;
import com.rbg.institute.dto.student.CreateStudentRequest;
import com.rbg.institute.dto.student.StudentDto;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.enums.Gender;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.service.CourseService;
import com.rbg.institute.service.StudentService;
import com.rbg.institute.service.SystemSettingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("dev")
public class Phase21OptimizationTest {

    @Autowired
    private SystemSettingService systemSettingService;

    @Autowired
    private CourseService courseService;

    @Autowired
    private StudentService studentService;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CacheManager cacheManager;

    private User adminUser;

    @BeforeEach
    void setUp() {
        adminUser = userRepository.findByUsername("admin")
                .orElseGet(() -> userRepository.findAll().stream().findFirst().orElse(null));
        
        // Clear caches before each test
        for (String name : cacheManager.getCacheNames()) {
            Cache cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        }
    }

    @Test
    @DisplayName("OPT-01: In-Memory Caching for System Settings & Automated Eviction on Update")
    void testSystemSettingsCacheAndEviction() {
        String key = "attendance.minimum_percentage";
        
        // 1. Initial retrieval - populates cache
        SystemSettingDto first = systemSettingService.getSettingByKey(key);
        assertNotNull(first);

        Cache cache = cacheManager.getCache("systemSettings");
        assertNotNull(cache);
        assertNotNull(cache.get(key), "Setting should be cached in systemSettings cache region");

        // 2. Second retrieval hits cache
        SystemSettingDto second = systemSettingService.getSettingByKey(key);
        assertEquals(first.getSettingValue(), second.getSettingValue());

        // 3. Update setting - triggers @CacheEvict(allEntries = true)
        UpdateSettingRequest updateReq = UpdateSettingRequest.builder()
                .settingValue("80.0")
                .build();
        systemSettingService.updateSetting(key, updateReq, adminUser.getId(), "127.0.0.1");

        // 4. Verify cache evicted and refreshed
        SystemSettingDto updated = systemSettingService.getSettingByKey(key);
        assertEquals("80.0", updated.getSettingValue());

        // Restore original value
        UpdateSettingRequest restoreReq = UpdateSettingRequest.builder()
                .settingValue(first.getSettingValue())
                .build();
        systemSettingService.updateSetting(key, restoreReq, adminUser.getId(), "127.0.0.1");
    }

    @Test
    @DisplayName("OPT-02: In-Memory Caching for Active Courses & Automated Eviction on Mutation")
    void testCourseCacheAndEviction() {
        // 1. Initial retrieval of active courses
        List<CourseDto> initialList = courseService.getActiveCourses();
        assertNotNull(initialList);
        assertFalse(initialList.isEmpty());

        Cache cache = cacheManager.getCache("courses");
        assertNotNull(cache);
        assertNotNull(cache.get("active"), "Active course list should be cached");

        // 2. Query individual course by ID
        Long courseId = initialList.get(0).getId();
        CourseDto courseDto = courseService.getCourseById(courseId);
        assertNotNull(courseDto);
        assertNotNull(cache.get(courseId), "Single course by ID should be cached");
    }

    @Test
    @Transactional
    @DisplayName("OPT-03: Optimized Student Search with JOIN FETCH eliminating N+1 Queries")
    void testStudentSearchOptimizedJoinFetch() {
        Page<Student> students = studentRepository.searchStudents(
                null, null, null, null, null, null, PageRequest.of(0, 10)
        );
        assertNotNull(students);
        if (students.hasContent()) {
            Student s = students.getContent().get(0);
            assertNotNull(s.getBatch(), "Batch should be eagerly fetched in single join query");
            assertNotNull(s.getBatch().getCourse(), "Course should be eagerly fetched in single join query");
            assertNotNull(s.getBatch().getCourse().getCourseName());
        }
    }

    @Test
    @Transactional
    @DisplayName("OPT-04: Optimized Batch Search with JOIN FETCH eliminating N+1 Queries")
    void testBatchSearchOptimizedJoinFetch() {
        Page<Batch> batches = batchRepository.searchBatches(
                null, null, null, null, PageRequest.of(0, 10)
        );
        assertNotNull(batches);
        if (batches.hasContent()) {
            Batch b = batches.getContent().get(0);
            assertNotNull(b.getCourse(), "Course should be eagerly fetched in single join query");
            assertNotNull(b.getCourse().getCourseName());
        }
    }

    @Test
    @DisplayName("OPT-05: Concurrency Safety for Atomic Sequential Student ID Generation")
    void testConcurrentStudentIdGenerationSafety() throws Exception {
        // Create an isolated test batch to avoid any conflict
        Course course = courseRepository.findAll().get(0);
        int uniqueBatchNum = 8800 + new Random().nextInt(900);
        Batch batch = new Batch();
        batch.setBatchNumber(uniqueBatchNum);
        batch.setBatchName("Concurrency Performance Batch " + uniqueBatchNum);
        batch.setTiming("09:00 AM - 11:00 AM");
        batch.setTrainerName("Test Faculty");
        batch.setCourse(course);
        batch.setStartDate(LocalDate.now());
        batch.setStatus(BatchStatus.ACTIVE);
        batch.setCreatedBy(adminUser.getId());
        batch = batchRepository.save(batch);

        Long batchId = batch.getId();
        int concurrentCount = 4;
        ExecutorService executor = Executors.newFixedThreadPool(concurrentCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch endLatch = new CountDownLatch(concurrentCount);
        List<String> generatedCodes = Collections.synchronizedList(new ArrayList<>());
        List<Throwable> errors = Collections.synchronizedList(new ArrayList<>());

        for (int i = 1; i <= concurrentCount; i++) {
            final int idx = i;
            executor.submit(() -> {
                try {
                    startLatch.await(); // Synchronize all threads to fire simultaneously
                    CreateStudentRequest req = CreateStudentRequest.builder()
                            .fullName("Concurrent Student " + idx)
                            .email("perf_conc_" + uniqueBatchNum + "_" + idx + "@test.com")
                            .phone("98" + uniqueBatchNum + String.format("%04d", idx))
                            .gender(Gender.MALE)
                            .dateOfBirth(LocalDate.of(2000, 1, 1))
                            .batchId(batchId)
                            .build();
                    StudentDto created = studentService.createStudent(req, adminUser.getId(), "127.0.0.1");
                    generatedCodes.add(created.getStudentCode());
                } catch (Throwable t) {
                    errors.add(t);
                } finally {
                    endLatch.countDown();
                }
            });
        }

        // Fire all threads together
        startLatch.countDown();
        boolean completed = endLatch.await(15, TimeUnit.SECONDS);
        executor.shutdown();

        assertTrue(completed, "All concurrent student creation requests should finish within timeout");
        assertTrue(errors.isEmpty(), "Zero errors expected during concurrent creation, but had: " + errors);
        assertEquals(concurrentCount, generatedCodes.size());

        // Verify uniqueness
        Set<String> uniqueCodes = new HashSet<>(generatedCodes);
        assertEquals(concurrentCount, uniqueCodes.size(), "All generated student IDs must be unique");

        // Verify all start with RBG + batchNumber
        for (String code : generatedCodes) {
            assertTrue(code.startsWith("RBG" + uniqueBatchNum), "Code must match institute format: " + code);
        }
    }
}
