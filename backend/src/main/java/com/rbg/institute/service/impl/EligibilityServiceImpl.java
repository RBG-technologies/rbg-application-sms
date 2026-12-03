package com.rbg.institute.service.impl;

import com.rbg.institute.dto.eligibility.*;
import com.rbg.institute.entity.Attendance;
import com.rbg.institute.entity.ExamAttempt;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.StudentFee;
import com.rbg.institute.enums.*;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.EligibilityService;
import com.rbg.institute.service.ExcelColumn;
import com.rbg.institute.service.ExcelExportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class EligibilityServiceImpl implements EligibilityService {

    private final StudentRepository studentRepository;
    private final SystemSettingRepository systemSettingRepository;
    private final AttendanceRepository attendanceRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final JobGuaranteeEnrollmentRepository jobGuaranteeEnrollmentRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final ExcelExportService excelExportService;

    @Override
    @Transactional(readOnly = true)
    public StudentEligibilityDto evaluateStudent(Long studentId, EligibilityContext context) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        if (context == null) {
            context = EligibilityContext.GENERAL;
        }

        double reqAtt = getAttendanceThreshold();
        double reqExam = getExamThreshold();

        return buildStudentEligibility(student, context, reqAtt, reqExam);
    }

    @Override
    @Transactional(readOnly = true)
    public EligibilityPageResponse evaluateBulk(BulkEligibilityFilterRequest filter) {
        final BulkEligibilityFilterRequest req = (filter != null) ? filter : BulkEligibilityFilterRequest.builder().build();
        EligibilityContext context = req.getContext() != null ? req.getContext() : EligibilityContext.GENERAL;
        double reqAtt = getAttendanceThreshold();
        double reqExam = getExamThreshold();

        StudentStatus status = null;
        if (req.getStudentStatus() != null && !req.getStudentStatus().isBlank()) {
            try {
                status = StudentStatus.valueOf(req.getStudentStatus().toUpperCase());
            } catch (Exception ignored) {
            }
        }

        // Fetch matching students (up to 2000 for institute reporting)
        List<Student> students = studentRepository.searchStudents(
                req.getSearch(),
                req.getBatchId(),
                req.getCourseId(),
                status,
                null,
                null,
                PageRequest.of(0, 2000)
        ).getContent();

        if (students.isEmpty()) {
            return EligibilityPageResponse.builder()
                    .content(Collections.emptyList())
                    .summary(EligibilitySummaryDto.builder()
                            .requiredAttendancePercentage(reqAtt)
                            .requiredExamPercentage(reqExam)
                            .build())
                    .page(0)
                    .size(req.getSize() != null ? req.getSize() : 25)
                    .totalElements(0)
                    .totalPages(0)
                    .appliedFilters(buildAppliedFilters(req))
                    .build();
        }

        List<Long> studentIds = students.stream().map(Student::getId).toList();

        // Bulk Pre-fetch 1: Attendance Counts
        Map<Long, long[]> attMap = new HashMap<>(); // [present, absent, leave]
        List<Object[]> attRows = attendanceRepository.countAttendanceByStudentIdsGroupedByStatus(studentIds);
        for (Object[] row : attRows) {
            Long sId = ((Number) row[0]).longValue();
            AttendanceStatus aStatus = (AttendanceStatus) row[1];
            long count = ((Number) row[2]).longValue();
            long[] counts = attMap.computeIfAbsent(sId, k -> new long[3]);
            if (aStatus == AttendanceStatus.PRESENT) counts[0] += count;
            else if (aStatus == AttendanceStatus.ABSENT) counts[1] += count;
            else if (aStatus == AttendanceStatus.LEAVE) counts[2] += count;
        }

        // Bulk Pre-fetch 2: Exam Averages
        Map<Long, double[]> examMap = new HashMap<>(); // [avgPct, count]
        List<Object[]> examRows = examAttemptRepository.averageExamPercentageByStudentIds(studentIds);
        for (Object[] row : examRows) {
            Long sId = ((Number) row[0]).longValue();
            double avg = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
            long count = ((Number) row[2]).longValue();
            examMap.put(sId, new double[]{avg, (double) count});
        }

        // Bulk Pre-fetch 3: Fee Balances
        Map<Long, BigDecimal> feeMap = new HashMap<>();
        List<Object[]> feeRows = studentFeeRepository.sumBalanceAmountByStudentIds(studentIds);
        for (Object[] row : feeRows) {
            Long sId = ((Number) row[0]).longValue();
            BigDecimal bal = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
            feeMap.put(sId, bal);
        }

        // Bulk Pre-fetch 4: Active Job Guarantee Enrollments
        Set<Long> jgSet = new HashSet<>(jobGuaranteeEnrollmentRepository.findActiveJobGuaranteeStudentIds(studentIds));

        // Evaluate in memory
        List<StudentEligibilityDto> evaluatedList = new ArrayList<>(students.size());
        for (Student s : students) {
            evaluatedList.add(buildStudentEligibilityFromMaps(s, context, reqAtt, reqExam, attMap, examMap, feeMap, jgSet));
        }

        // Calculate aggregate summary across ALL matching records before filtering by eligible status
        long totalEvaluated = evaluatedList.size();
        long eligibleCount = evaluatedList.stream().filter(StudentEligibilityDto::isOverallEligible).count();
        long notEligibleCount = totalEvaluated - eligibleCount;
        long notEvaluatedCount = evaluatedList.stream().filter(e ->
                e.getAttendance().getStatus() == EligibilityStatus.NOT_EVALUATED ||
                e.getExam().getStatus() == EligibilityStatus.NOT_EVALUATED
        ).count();

        long attFailures = evaluatedList.stream().filter(e -> !e.getAttendance().isEligible()).count();
        long examFailures = evaluatedList.stream().filter(e -> !e.getExam().isEligible()).count();
        long feeFailures = evaluatedList.stream().filter(e -> !e.getFees().isEligible()).count();
        long jgFailures = evaluatedList.stream().filter(e -> e.getJobGuarantee() != null && !e.getJobGuarantee().isEligible()).count();
        long statusFailures = evaluatedList.stream().filter(e -> !e.getStudentStatusCheck().isEligible()).count();

        EligibilitySummaryDto summary = EligibilitySummaryDto.builder()
                .totalEvaluated(totalEvaluated)
                .eligibleCount(eligibleCount)
                .notEligibleCount(notEligibleCount)
                .notEvaluatedCount(notEvaluatedCount)
                .attendanceFailures(attFailures)
                .examFailures(examFailures)
                .feeFailures(feeFailures)
                .jobGuaranteeFailures(jgFailures)
                .statusFailures(statusFailures)
                .requiredAttendancePercentage(reqAtt)
                .requiredExamPercentage(reqExam)
                .build();

        // Optional post-filter by eligible status
        if (req.getEligible() != null) {
            evaluatedList = evaluatedList.stream()
                    .filter(e -> e.isOverallEligible() == req.getEligible())
                    .collect(Collectors.toList());
        }

        // Pagination
        int page = (req.getPage() != null && req.getPage() >= 0) ? req.getPage() : 0;
        int size = (req.getSize() != null && req.getSize() > 0) ? req.getSize() : 25;
        int totalElements = evaluatedList.size();
        int from = Math.min(page * size, totalElements);
        int to = Math.min(from + size, totalElements);
        List<StudentEligibilityDto> pagedContent = evaluatedList.subList(from, to);
        int totalPages = (int) Math.ceil((double) totalElements / size);

        return EligibilityPageResponse.builder()
                .content(pagedContent)
                .summary(summary)
                .page(page)
                .size(size)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .appliedFilters(buildAppliedFilters(req))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public EligibilitySummaryDto getEligibilitySummary(BulkEligibilityFilterRequest filter) {
        EligibilityPageResponse response = evaluateBulk(filter);
        return response.getSummary();
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportEligibilityToExcel(BulkEligibilityFilterRequest filter) {
        if (filter == null) {
            filter = BulkEligibilityFilterRequest.builder().build();
        }
        // Evaluate all matching records without pagination
        BulkEligibilityFilterRequest unpagedRequest = BulkEligibilityFilterRequest.builder()
                .courseId(filter.getCourseId())
                .batchId(filter.getBatchId())
                .studentStatus(filter.getStudentStatus())
                .context(filter.getContext() != null ? filter.getContext() : EligibilityContext.GENERAL)
                .eligible(filter.getEligible())
                .search(filter.getSearch())
                .page(0)
                .size(10000)
                .build();

        EligibilityPageResponse pageResponse = evaluateBulk(unpagedRequest);
        List<StudentEligibilityDto> allData = pageResponse.getContent();

        List<ExcelColumn<StudentEligibilityDto>> columns = List.of(
                ExcelColumn.text("Student ID", StudentEligibilityDto::getStudentCode),
                ExcelColumn.text("Student Name", StudentEligibilityDto::getStudentName),
                ExcelColumn.text("Course", StudentEligibilityDto::getCourseName),
                ExcelColumn.text("Batch", s -> s.getBatchNumber() != null ? "Batch " + s.getBatchNumber() : "-"),
                ExcelColumn.text("Context", s -> s.getContext() != null ? s.getContext().name() : "GENERAL"),
                ExcelColumn.percentage("Attendance %", s -> s.getAttendance() != null ? s.getAttendance().getNumericActual() : null),
                ExcelColumn.percentage("Required Att %", s -> s.getAttendance() != null ? s.getAttendance().getNumericRequired() : null),
                ExcelColumn.percentage("Exam %", s -> s.getExam() != null ? s.getExam().getNumericActual() : null),
                ExcelColumn.percentage("Required Exam %", s -> s.getExam() != null ? s.getExam().getNumericRequired() : null),
                ExcelColumn.currency("Outstanding", s -> s.getFees() != null && s.getFees().getNumericActual() != null ? BigDecimal.valueOf(s.getFees().getNumericActual()) : BigDecimal.ZERO),
                ExcelColumn.text("Job Guarantee", s -> s.getJobGuarantee() != null ? s.getJobGuarantee().getActualValue() : "NO"),
                ExcelColumn.text("Overall Eligibility", s -> s.getOverallStatus() != null ? s.getOverallStatus().name() : "NOT_ELIGIBLE"),
                ExcelColumn.text("Reasons", s -> s.getReasons() != null && !s.getReasons().isEmpty() ? String.join("; ", s.getReasons()) : "None")
        );

        Map<String, String> appliedFilters = pageResponse.getAppliedFilters();

        try {
            return excelExportService.generateExcelReport(
                    "Eligibility Evaluation Report",
                    "Eligibility",
                    appliedFilters,
                    columns,
                    allData
            );
        } catch (Exception e) {
            log.error("Failed to generate eligibility Excel report", e);
            throw new RuntimeException("Unable to generate Excel report: " + e.getMessage(), e);
        }
    }

    // -------------------------------------------------------------
    // Private Helpers
    // -------------------------------------------------------------

    private StudentEligibilityDto buildStudentEligibility(Student s, EligibilityContext context, double reqAtt, double reqExam) {
        RuleEvaluationDto statusCheck = evaluateStatus(s);
        RuleEvaluationDto attendance = evaluateAttendance(s.getId(), reqAtt);
        RuleEvaluationDto exam = evaluateExam(s.getId(), reqExam);
        RuleEvaluationDto fees = evaluateFees(s.getId());
        RuleEvaluationDto jobGuarantee = evaluateJobGuarantee(s.getId(), s.getJobGuarantee());

        return finalizeEligibilityDto(s, context, statusCheck, attendance, exam, fees, jobGuarantee);
    }

    private StudentEligibilityDto buildStudentEligibilityFromMaps(
            Student s,
            EligibilityContext context,
            double reqAtt,
            double reqExam,
            Map<Long, long[]> attMap,
            Map<Long, double[]> examMap,
            Map<Long, BigDecimal> feeMap,
            Set<Long> jgSet
    ) {
        RuleEvaluationDto statusCheck = evaluateStatus(s);

        // Attendance Evaluation
        long[] attCounts = attMap.get(s.getId());
        RuleEvaluationDto attendance;
        if (attCounts == null || (attCounts[0] + attCounts[1] + attCounts[2] == 0)) {
            attendance = RuleEvaluationDto.builder()
                    .ruleType("ATTENDANCE_ELIGIBILITY")
                    .eligible(false)
                    .status(EligibilityStatus.NOT_EVALUATED)
                    .actualValue("N/A")
                    .requiredValue(String.format(">= %.0f%%", reqAtt))
                    .numericRequired(reqAtt)
                    .reason("No attendance data is available.")
                    .details("No attendance records recorded")
                    .build();
        } else {
            long present = attCounts[0];
            long absent = attCounts[1];
            long leave = attCounts[2];
            double pct = (present + absent > 0) ? (present * 100.0 / (present + absent)) : 100.0;
            pct = Math.round(pct * 10.0) / 10.0;
            boolean isEligible = pct >= reqAtt;
            String reason = isEligible ? null : String.format("Attendance is %.1f%%, below the required %.0f%%.", pct, reqAtt);
            attendance = RuleEvaluationDto.builder()
                    .ruleType("ATTENDANCE_ELIGIBILITY")
                    .eligible(isEligible)
                    .status(isEligible ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE)
                    .numericActual(pct)
                    .numericRequired(reqAtt)
                    .actualValue(String.format("%.1f%%", pct))
                    .requiredValue(String.format(">= %.0f%%", reqAtt))
                    .reason(reason)
                    .details(String.format("Present: %d, Absent: %d, Leaves: %d (excluded)", present, absent, leave))
                    .build();
        }

        // Exam Evaluation
        double[] examData = examMap.get(s.getId());
        RuleEvaluationDto exam;
        if (examData == null || examData[1] == 0) {
            exam = RuleEvaluationDto.builder()
                    .ruleType("EXAM_ELIGIBILITY")
                    .eligible(false)
                    .status(EligibilityStatus.NOT_EVALUATED)
                    .actualValue("N/A")
                    .requiredValue(String.format(">= %.0f%%", reqExam))
                    .numericRequired(reqExam)
                    .reason("No evaluated exam result is available.")
                    .details("No completed exam attempts found")
                    .build();
        } else {
            double avgPct = Math.round(examData[0] * 10.0) / 10.0;
            boolean isEligible = avgPct >= reqExam;
            String reason = isEligible ? null : String.format("Exam score is %.1f%%, below the required %.0f%%.", avgPct, reqExam);
            exam = RuleEvaluationDto.builder()
                    .ruleType("EXAM_ELIGIBILITY")
                    .eligible(isEligible)
                    .status(isEligible ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE)
                    .numericActual(avgPct)
                    .numericRequired(reqExam)
                    .actualValue(String.format("%.1f%%", avgPct))
                    .requiredValue(String.format(">= %.0f%%", reqExam))
                    .reason(reason)
                    .details(String.format("Average across %d exams", (int) examData[1]))
                    .build();
        }

        // Fee Evaluation
        BigDecimal outstanding = feeMap.getOrDefault(s.getId(), BigDecimal.ZERO);
        boolean feeEligible = outstanding.compareTo(BigDecimal.ZERO) <= 0;
        String feeReason = feeEligible ? null : String.format("Outstanding fee balance is ₹%,.0f.", outstanding.doubleValue());
        RuleEvaluationDto fees = RuleEvaluationDto.builder()
                .ruleType("FEE_ELIGIBILITY")
                .eligible(feeEligible)
                .status(feeEligible ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE)
                .numericActual(outstanding.doubleValue())
                .numericRequired(0.0)
                .actualValue(String.format("₹%,.0f", outstanding.doubleValue()))
                .requiredValue("₹0")
                .reason(feeReason)
                .details(feeEligible ? "Fully paid" : String.format("Pending balance: ₹%,.0f", outstanding.doubleValue()))
                .build();

        // Job Guarantee Evaluation
        boolean isJgActive = jgSet.contains(s.getId()) || Boolean.TRUE.equals(s.getJobGuarantee());
        RuleEvaluationDto jobGuarantee;
        if (isJgActive) {
            jobGuarantee = RuleEvaluationDto.builder()
                    .ruleType("JOB_GUARANTEE_ELIGIBILITY")
                    .eligible(true)
                    .status(EligibilityStatus.ELIGIBLE)
                    .actualValue("ACTIVE")
                    .requiredValue("ACTIVE")
                    .details("Enrolled in Job Guarantee")
                    .build();
        } else {
            jobGuarantee = RuleEvaluationDto.builder()
                    .ruleType("JOB_GUARANTEE_ELIGIBILITY")
                    .eligible(false)
                    .status(EligibilityStatus.NOT_ELIGIBLE)
                    .actualValue("NOT_ENROLLED")
                    .requiredValue("ACTIVE")
                    .reason("Student is not enrolled in Job Guarantee.")
                    .details("No active Job Guarantee enrollment")
                    .build();
        }

        return finalizeEligibilityDto(s, context, statusCheck, attendance, exam, fees, jobGuarantee);
    }

    private StudentEligibilityDto finalizeEligibilityDto(
            Student s,
            EligibilityContext context,
            RuleEvaluationDto statusCheck,
            RuleEvaluationDto attendance,
            RuleEvaluationDto exam,
            RuleEvaluationDto fees,
            RuleEvaluationDto jobGuarantee
    ) {
        List<String> reasons = new ArrayList<>();
        // Priority of reasons:
        // 1. Student Status
        if (!statusCheck.isEligible()) reasons.add(statusCheck.getReason());
        // 2. Attendance
        if (!attendance.isEligible()) reasons.add(attendance.getReason());
        // 3. Exam
        if (!exam.isEligible()) reasons.add(exam.getReason());
        // 4. Fees
        if (!fees.isEligible()) reasons.add(fees.getReason());
        // 5. Job Guarantee (when context mandates it)
        if (context == EligibilityContext.JOB_GUARANTEE && !jobGuarantee.isEligible()) {
            reasons.add(jobGuarantee.getReason());
        }

        boolean overall = statusCheck.isEligible()
                && attendance.isEligible()
                && exam.isEligible()
                && fees.isEligible()
                && (context != EligibilityContext.JOB_GUARANTEE || jobGuarantee.isEligible());

        EligibilityStatus overallStatus = overall ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE;

        return StudentEligibilityDto.builder()
                .studentId(s.getId())
                .studentCode(s.getStudentCode())
                .studentName(s.getFullName())
                .phone(s.getPhone())
                .email(s.getEmail())
                .courseId(s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getId() : null)
                .courseName(s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getCourseName() : "-")
                .batchId(s.getBatch() != null ? s.getBatch().getId() : null)
                .batchNumber(s.getBatch() != null ? s.getBatch().getBatchNumber() : null)
                .studentStatus(s.getStatus() != null ? s.getStatus().name() : "UNKNOWN")
                .context(context)
                .overallStatus(overallStatus)
                .overallEligible(overall)
                .studentStatusCheck(statusCheck)
                .attendance(attendance)
                .exam(exam)
                .fees(fees)
                .jobGuarantee(jobGuarantee)
                .reasons(reasons)
                .evaluatedAt(LocalDateTime.now())
                .build();
    }

    private RuleEvaluationDto evaluateStatus(Student s) {
        if (s.getStatus() == StudentStatus.DROPPED || s.getStatus() == StudentStatus.INACTIVE) {
            return RuleEvaluationDto.builder()
                    .ruleType("STUDENT_STATUS_ELIGIBILITY")
                    .eligible(false)
                    .status(EligibilityStatus.NOT_ELIGIBLE)
                    .actualValue(s.getStatus().name())
                    .requiredValue("ACTIVE")
                    .reason("Student status is " + s.getStatus().name() + ".")
                    .details("Inactive or dropped student")
                    .build();
        }
        return RuleEvaluationDto.builder()
                .ruleType("STUDENT_STATUS_ELIGIBILITY")
                .eligible(true)
                .status(EligibilityStatus.ELIGIBLE)
                .actualValue(s.getStatus() != null ? s.getStatus().name() : "ACTIVE")
                .requiredValue("ACTIVE")
                .details("Student record is active")
                .build();
    }

    private RuleEvaluationDto evaluateAttendance(Long studentId, double reqAtt) {
        List<Attendance> records = attendanceRepository.findByStudentId(studentId);
        if (records == null || records.isEmpty()) {
            return RuleEvaluationDto.builder()
                    .ruleType("ATTENDANCE_ELIGIBILITY")
                    .eligible(false)
                    .status(EligibilityStatus.NOT_EVALUATED)
                    .actualValue("N/A")
                    .requiredValue(String.format(">= %.0f%%", reqAtt))
                    .numericRequired(reqAtt)
                    .reason("No attendance data is available.")
                    .details("No attendance records recorded")
                    .build();
        }

        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long leave = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LEAVE).count();

        double pct = (present + absent > 0) ? (present * 100.0 / (present + absent)) : 100.0;
        pct = Math.round(pct * 10.0) / 10.0;
        boolean isEligible = pct >= reqAtt;
        String reason = isEligible ? null : String.format("Attendance is %.1f%%, below the required %.0f%%.", pct, reqAtt);

        return RuleEvaluationDto.builder()
                .ruleType("ATTENDANCE_ELIGIBILITY")
                .eligible(isEligible)
                .status(isEligible ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE)
                .numericActual(pct)
                .numericRequired(reqAtt)
                .actualValue(String.format("%.1f%%", pct))
                .requiredValue(String.format(">= %.0f%%", reqAtt))
                .reason(reason)
                .details(String.format("Present: %d, Absent: %d, Leaves: %d (excluded)", present, absent, leave))
                .build();
    }

    private RuleEvaluationDto evaluateExam(Long studentId, double reqExam) {
        List<ExamAttempt> attempts = examAttemptRepository.findByStudentId(studentId).stream()
                .filter(a -> a.getPercentage() != null)
                .toList();

        if (attempts.isEmpty()) {
            return RuleEvaluationDto.builder()
                    .ruleType("EXAM_ELIGIBILITY")
                    .eligible(false)
                    .status(EligibilityStatus.NOT_EVALUATED)
                    .actualValue("N/A")
                    .requiredValue(String.format(">= %.0f%%", reqExam))
                    .numericRequired(reqExam)
                    .reason("No evaluated exam result is available.")
                    .details("No completed exam attempts found")
                    .build();
        }

        double avgPct = attempts.stream()
                .mapToDouble(a -> a.getPercentage() != null ? a.getPercentage().doubleValue() : 0.0)
                .average()
                .orElse(0.0);
        avgPct = Math.round(avgPct * 10.0) / 10.0;
        boolean isEligible = avgPct >= reqExam;
        String reason = isEligible ? null : String.format("Exam score is %.1f%%, below the required %.0f%%.", avgPct, reqExam);

        return RuleEvaluationDto.builder()
                .ruleType("EXAM_ELIGIBILITY")
                .eligible(isEligible)
                .status(isEligible ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE)
                .numericActual(avgPct)
                .numericRequired(reqExam)
                .actualValue(String.format("%.1f%%", avgPct))
                .requiredValue(String.format(">= %.0f%%", reqExam))
                .reason(reason)
                .details(String.format("Average across %d exams", attempts.size()))
                .build();
    }

    private RuleEvaluationDto evaluateFees(Long studentId) {
        List<StudentFee> fees = studentFeeRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .filter(sf -> sf.getStatus() != FeeStatus.CANCELLED)
                .toList();

        BigDecimal outstanding = fees.stream()
                .map(StudentFee::getBalanceAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        boolean feeEligible = outstanding.compareTo(BigDecimal.ZERO) <= 0;
        String feeReason = feeEligible ? null : String.format("Outstanding fee balance is ₹%,.0f.", outstanding.doubleValue());

        return RuleEvaluationDto.builder()
                .ruleType("FEE_ELIGIBILITY")
                .eligible(feeEligible)
                .status(feeEligible ? EligibilityStatus.ELIGIBLE : EligibilityStatus.NOT_ELIGIBLE)
                .numericActual(outstanding.doubleValue())
                .numericRequired(0.0)
                .actualValue(String.format("₹%,.0f", outstanding.doubleValue()))
                .requiredValue("₹0")
                .reason(feeReason)
                .details(feeEligible ? "Fully paid" : String.format("Pending balance: ₹%,.0f", outstanding.doubleValue()))
                .build();
    }

    private RuleEvaluationDto evaluateJobGuarantee(Long studentId, Boolean studentJgFlag) {
        boolean isJgActive = jobGuaranteeEnrollmentRepository.existsByStudentIdAndStatus(studentId, JobGuaranteeStatus.ACTIVE)
                || Boolean.TRUE.equals(studentJgFlag);

        if (isJgActive) {
            return RuleEvaluationDto.builder()
                    .ruleType("JOB_GUARANTEE_ELIGIBILITY")
                    .eligible(true)
                    .status(EligibilityStatus.ELIGIBLE)
                    .actualValue("ACTIVE")
                    .requiredValue("ACTIVE")
                    .details("Enrolled in Job Guarantee")
                    .build();
        }

        return RuleEvaluationDto.builder()
                .ruleType("JOB_GUARANTEE_ELIGIBILITY")
                .eligible(false)
                .status(EligibilityStatus.NOT_ELIGIBLE)
                .actualValue("NOT_ENROLLED")
                .requiredValue("ACTIVE")
                .reason("Student is not enrolled in Job Guarantee.")
                .details("No active Job Guarantee enrollment")
                .build();
    }

    private double getAttendanceThreshold() {
        return systemSettingRepository.findBySettingKey("attendance.minimum_percentage")
                .map(s -> {
                    try {
                        return Double.parseDouble(s.getSettingValue());
                    } catch (Exception e) {
                        return 75.0;
                    }
                })
                .orElse(75.0);
    }

    private double getExamThreshold() {
        return systemSettingRepository.findBySettingKey("exam.minimum_percentage")
                .map(s -> {
                    try {
                        return Double.parseDouble(s.getSettingValue());
                    } catch (Exception e) {
                        return 70.0;
                    }
                })
                .orElse(70.0);
    }

    private Map<String, String> buildAppliedFilters(BulkEligibilityFilterRequest filter) {
        Map<String, String> map = new LinkedHashMap<>();
        if (filter.getContext() != null) {
            map.put("Context", filter.getContext().name());
        }
        if (filter.getCourseId() != null) {
            courseRepository.findById(filter.getCourseId())
                    .ifPresent(c -> map.put("Course", c.getCourseName()));
        }
        if (filter.getBatchId() != null) {
            batchRepository.findById(filter.getBatchId())
                    .ifPresent(b -> map.put("Batch", "Batch " + b.getBatchNumber()));
        }
        if (filter.getStudentStatus() != null && !filter.getStudentStatus().isBlank()) {
            map.put("Student Status", filter.getStudentStatus().toUpperCase());
        }
        if (filter.getEligible() != null) {
            map.put("Eligibility Filter", filter.getEligible() ? "Eligible Only" : "Not Eligible Only");
        }
        if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
            map.put("Search", filter.getSearch());
        }
        return map;
    }
}
