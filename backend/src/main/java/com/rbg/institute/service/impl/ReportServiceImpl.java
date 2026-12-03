package com.rbg.institute.service.impl;

import com.rbg.institute.dto.report.*;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import org.springframework.security.access.AccessDeniedException;
import com.rbg.institute.repository.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.ExcelColumn;
import com.rbg.institute.service.ExcelExportService;
import com.rbg.institute.service.ReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportServiceImpl implements ReportService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final AttendanceRepository attendanceRepository;
    private final OnlineExamRepository onlineExamRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final PaymentRepository paymentRepository;
    private final JobGuaranteeEnrollmentRepository jobGuaranteeEnrollmentRepository;
    private final ExcelExportService excelExportService;
    private final com.rbg.institute.service.EligibilityService eligibilityService;

    @Override
    @SuppressWarnings("unchecked")
    public <T> ReportPageResponse<T> generateReport(ReportType type, ReportFilterRequest filter, CustomUserDetails userDetails) {
        validatePermissions(type, userDetails);
        validateDateRange(filter);

        List<T> allData = (List<T>) fetchReportData(type, filter);
        ReportSummaryDto summary = calculateSummary(type, allData, filter);
        Map<String, String> appliedFilters = buildAppliedFilters(type, filter);

        int total = allData.size();
        int page = filter.getPage() != null && filter.getPage() >= 0 ? filter.getPage() : 0;
        int size = filter.getSize() != null && filter.getSize() > 0 ? filter.getSize() : 25;
        int totalPages = (int) Math.ceil((double) total / size);
        if (totalPages == 0) totalPages = 1;

        int fromIndex = Math.min(page * size, total);
        int toIndex = Math.min(fromIndex + size, total);
        List<T> pageContent = allData.subList(fromIndex, toIndex);

        return ReportPageResponse.<T>builder()
                .reportType(type)
                .reportTitle(type.getDisplayName())
                .content(pageContent)
                .page(page)
                .size(size)
                .totalElements(total)
                .totalPages(totalPages)
                .first(page == 0)
                .last(page >= totalPages - 1)
                .summary(summary)
                .appliedFilters(appliedFilters)
                .build();
    }

    @Override
    @SuppressWarnings("unchecked")
    public byte[] exportReportToExcel(ReportType type, ReportFilterRequest filter, CustomUserDetails userDetails) {
        validatePermissions(type, userDetails);
        validateDateRange(filter);

        List<?> allData = fetchReportData(type, filter);
        Map<String, String> appliedFilters = buildAppliedFilters(type, filter);

        try {
            switch (type) {
                case STUDENT_MASTER:
                case COURSE_WISE_STUDENT:
                case BATCH_WISE_STUDENT:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "Students", appliedFilters,
                            (List<ExcelColumn<StudentReportItemDto>>) (List<?>) getStudentColumns(),
                            (List<StudentReportItemDto>) allData
                    );
                case JOB_GUARANTEE_STUDENT:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "JobGuarantee", appliedFilters,
                            (List<ExcelColumn<JobGuaranteeReportItemDto>>) (List<?>) getJobGuaranteeColumns(),
                            (List<JobGuaranteeReportItemDto>) allData
                    );
                case DAILY_ATTENDANCE:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "DailyAttendance", appliedFilters,
                            (List<ExcelColumn<DailyAttendanceReportItemDto>>) (List<?>) getDailyAttendanceColumns(),
                            (List<DailyAttendanceReportItemDto>) allData
                    );
                case MONTHLY_ATTENDANCE:
                case LOW_ATTENDANCE:
                case JOB_GUARANTEE_ATTENDANCE:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "MonthlyAttendance", appliedFilters,
                            (List<ExcelColumn<MonthlyAttendanceReportItemDto>>) (List<?>) getMonthlyAttendanceColumns(),
                            (List<MonthlyAttendanceReportItemDto>) allData
                    );
                case EXAM_RESULT:
                case LOW_EXAM_PERFORMANCE:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "ExamResults", appliedFilters,
                            (List<ExcelColumn<ExamResultReportItemDto>>) (List<?>) getExamResultColumns(),
                            (List<ExamResultReportItemDto>) allData
                    );
                case STUDENT_EXAM_PERFORMANCE:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "ExamPerformance", appliedFilters,
                            (List<ExcelColumn<ExamPerformanceReportItemDto>>) (List<?>) getExamPerformanceColumns(),
                            (List<ExamPerformanceReportItemDto>) allData
                    );
                case FEE_SUMMARY:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "FeeSummary", appliedFilters,
                            (List<ExcelColumn<FeeSummaryReportItemDto>>) (List<?>) getFeeSummaryColumns(),
                            (List<FeeSummaryReportItemDto>) allData
                    );
                case PAYMENT_COLLECTION:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "Payments", appliedFilters,
                            (List<ExcelColumn<PaymentCollectionReportItemDto>>) (List<?>) getPaymentColumns(),
                            (List<PaymentCollectionReportItemDto>) allData
                    );
                case OUTSTANDING_FEES:
                case OVERDUE_FEES:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "OutstandingFees", appliedFilters,
                            (List<ExcelColumn<OutstandingFeeReportItemDto>>) (List<?>) getOutstandingFeeColumns(),
                            (List<OutstandingFeeReportItemDto>) allData
                    );
                case BATCH_SUMMARY:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "Batches", appliedFilters,
                            (List<ExcelColumn<BatchSummaryReportItemDto>>) (List<?>) getBatchSummaryColumns(),
                            (List<BatchSummaryReportItemDto>) allData
                    );
                case COURSE_SUMMARY:
                    return excelExportService.generateExcelReport(
                            type.getDisplayName(), "Courses", appliedFilters,
                            (List<ExcelColumn<CourseSummaryReportItemDto>>) (List<?>) getCourseSummaryColumns(),
                            (List<CourseSummaryReportItemDto>) allData
                    );
                case ELIGIBILITY_REPORT:
                    return eligibilityService.exportEligibilityToExcel(
                            com.rbg.institute.dto.eligibility.BulkEligibilityFilterRequest.builder()
                                    .courseId(filter.getCourseId())
                                    .batchId(filter.getBatchId())
                                    .studentStatus(filter.getStudentStatus() != null ? filter.getStudentStatus().name() : null)
                                    .search(filter.getSearch())
                                    .build()
                    );
                default:
                    throw new IllegalArgumentException("Unsupported report type for Excel export: " + type);
            }
        } catch (IOException e) {
            log.error("Failed to generate Excel export for report: {}", type, e);
            throw new RuntimeException("Unable to generate Excel report: " + e.getMessage(), e);
        }
    }

    @Override
    public String getExcelFilename(ReportType type) {
        String safeName = type.name().toLowerCase().replace("_", "-");
        String dateStr = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        return "RBG-" + safeName + "-" + dateStr + ".xlsx";
    }

    private void validatePermissions(ReportType type, CustomUserDetails userDetails) {
        if (userDetails == null) {
            throw new AccessDeniedException("Authentication required");
        }

        boolean isSuperAdmin = hasRoleOrAuthority(userDetails, "ROLE_SUPER_ADMIN");
        boolean isAdmin = hasRoleOrAuthority(userDetails, "ROLE_ADMIN");

        if (isSuperAdmin || isAdmin) {
            return;
        }

        // Financial reports require FEE_VIEW or PAYMENT_VIEW
        if (type == ReportType.FEE_SUMMARY || type == ReportType.OUTSTANDING_FEES || type == ReportType.OVERDUE_FEES) {
            if (!hasRoleOrAuthority(userDetails, "FEE_VIEW")) {
                throw new AccessDeniedException("Access denied: Fee management permission (FEE_VIEW) required");
            }
        } else if (type == ReportType.PAYMENT_COLLECTION) {
            if (!hasRoleOrAuthority(userDetails, "PAYMENT_VIEW") && !hasRoleOrAuthority(userDetails, "FEE_VIEW")) {
                throw new AccessDeniedException("Access denied: Payment management permission (PAYMENT_VIEW) required");
            }
        } else if (type == ReportType.STUDENT_MASTER || type == ReportType.COURSE_WISE_STUDENT ||
                   type == ReportType.BATCH_WISE_STUDENT || type == ReportType.JOB_GUARANTEE_STUDENT) {
            if (!hasRoleOrAuthority(userDetails, "STUDENT_VIEW")) {
                throw new AccessDeniedException("Access denied: Student viewing permission (STUDENT_VIEW) required");
            }
        } else if (type == ReportType.ELIGIBILITY_REPORT) {
            if (!hasRoleOrAuthority(userDetails, "ELIGIBILITY_VIEW")) {
                throw new AccessDeniedException("Access denied: Eligibility viewing permission (ELIGIBILITY_VIEW) required");
            }
        }
    }

    private boolean hasRoleOrAuthority(CustomUserDetails userDetails, String authority) {
        return userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals(authority));
    }

    private void validateDateRange(ReportFilterRequest filter) {
        if (filter.getFromDate() != null && filter.getToDate() != null) {
            if (filter.getFromDate().isAfter(filter.getToDate())) {
                throw new IllegalArgumentException("From Date cannot be after To Date");
            }
        }
    }

    private List<?> fetchReportData(ReportType type, ReportFilterRequest filter) {
        switch (type) {
            case STUDENT_MASTER:
            case COURSE_WISE_STUDENT:
            case BATCH_WISE_STUDENT:
                return fetchStudents(filter);
            case JOB_GUARANTEE_STUDENT:
                return fetchJobGuaranteeStudents(filter);
            case DAILY_ATTENDANCE:
                return fetchDailyAttendance(filter);
            case MONTHLY_ATTENDANCE:
                return fetchMonthlyAttendance(filter, null);
            case LOW_ATTENDANCE:
                Double threshold = filter.getAttendanceThreshold() != null ? filter.getAttendanceThreshold() : 75.0;
                return fetchMonthlyAttendance(filter, threshold);
            case JOB_GUARANTEE_ATTENDANCE:
                return fetchJobGuaranteeAttendance(filter);
            case EXAM_RESULT:
                return fetchExamResults(filter, null);
            case STUDENT_EXAM_PERFORMANCE:
                return fetchStudentExamPerformance(filter);
            case LOW_EXAM_PERFORMANCE:
                Double examThreshold = filter.getExamThreshold() != null ? filter.getExamThreshold() : 70.0;
                return fetchExamResults(filter, examThreshold);
            case FEE_SUMMARY:
                return fetchFeeSummary(filter);
            case PAYMENT_COLLECTION:
                return fetchPaymentCollection(filter);
            case OUTSTANDING_FEES:
                return fetchOutstandingFees(filter, false);
            case OVERDUE_FEES:
                return fetchOutstandingFees(filter, true);
            case BATCH_SUMMARY:
                return fetchBatchSummaries(filter);
            case COURSE_SUMMARY:
                return fetchCourseSummaries(filter);
            case ELIGIBILITY_REPORT:
                return eligibilityService.evaluateBulk(
                        com.rbg.institute.dto.eligibility.BulkEligibilityFilterRequest.builder()
                                .courseId(filter.getCourseId())
                                .batchId(filter.getBatchId())
                                .studentStatus(filter.getStudentStatus() != null ? filter.getStudentStatus().name() : null)
                                .search(filter.getSearch())
                                .page(0)
                                .size(2000)
                                .build()
                ).getContent();
            default:
                throw new IllegalArgumentException("Unsupported report type: " + type);
        }
    }

    // 1. Students
    private List<StudentReportItemDto> fetchStudents(ReportFilterRequest filter) {
        Page<Student> studentPage = studentRepository.searchStudents(
                filter.getSearch(),
                filter.getBatchId(),
                filter.getCourseId(),
                filter.getStudentStatus(),
                filter.getJobGuarantee(),
                null,
                PageRequest.of(0, 100000, Sort.by(Sort.Direction.ASC, "studentCode"))
        );

        return studentPage.getContent().stream().map(s -> {
            String cName = (s.getBatch() != null && s.getBatch().getCourse() != null)
                    ? s.getBatch().getCourse().getCourseName() : "-";
            Integer bNum = (s.getBatch() != null) ? s.getBatch().getBatchNumber() : null;

            return StudentReportItemDto.builder()
                    .studentId(s.getId())
                    .studentCode(s.getStudentCode())
                    .studentName(s.getFullName())
                    .phone(s.getPhone())
                    .email(s.getEmail())
                    .courseName(cName)
                    .batchNumber(bNum)
                    .qualification(s.getQualification())
                    .stream(s.getStream())
                    .passedOutYear(s.getPassedOutYear())
                    .jobGuarantee(s.getJobGuarantee())
                    .status(s.getStatus() != null ? s.getStatus().name() : "-")
                    .build();
        }).collect(Collectors.toList());
    }

    // 2. Job Guarantee Students
    private List<JobGuaranteeReportItemDto> fetchJobGuaranteeStudents(ReportFilterRequest filter) {
        // Query active students who have jobGuarantee = true
        ReportFilterRequest jgFilter = ReportFilterRequest.builder()
                .courseId(filter.getCourseId())
                .batchId(filter.getBatchId())
                .search(filter.getSearch())
                .studentStatus(filter.getStudentStatus())
                .jobGuarantee(true)
                .build();

        List<StudentReportItemDto> baseStudents = fetchStudents(jgFilter);

        // Fetch enrollment records for dates
        Map<Long, JobGuaranteeEnrollment> enrollmentsByStudent = jobGuaranteeEnrollmentRepository.findAll().stream()
                .filter(e -> e.getStudent() != null)
                .collect(Collectors.toMap(
                        e -> e.getStudent().getId(),
                        e -> e,
                        (existing, replacement) -> existing
                ));

        return baseStudents.stream().map(s -> {
            JobGuaranteeEnrollment jge = enrollmentsByStudent.get(s.getStudentId());
            LocalDate enrollDate = jge != null ? jge.getEnrollmentDate() : null;
            LocalDate startDate = jge != null ? jge.getStartDate() : null;
            String jgStatus = jge != null ? jge.getStatus().name() : (s.getStatus());

            return JobGuaranteeReportItemDto.builder()
                    .studentId(s.getStudentId())
                    .studentCode(s.getStudentCode())
                    .studentName(s.getStudentName())
                    .phone(s.getPhone())
                    .email(s.getEmail())
                    .mainCourseName(s.getCourseName())
                    .mainBatchNumber(s.getBatchNumber())
                    .jobGuaranteeStatus(jgStatus)
                    .enrollmentDate(enrollDate)
                    .startDate(startDate)
                    .build();
        }).collect(Collectors.toList());
    }

    // 3. Daily Attendance
    private List<DailyAttendanceReportItemDto> fetchDailyAttendance(ReportFilterRequest filter) {
        LocalDate date = filter.getAttendanceDate() != null ? filter.getAttendanceDate() : LocalDate.now();

        List<Attendance> records = attendanceRepository.searchAttendanceRecords(
                date,
                filter.getCourseId(),
                filter.getBatchId(),
                filter.getProgramType(),
                filter.getAttendanceStatus(),
                null,
                null,
                filter.getSearch()
        );

        return records.stream().map(a -> {
            Student s = a.getStudent();
            String cName = (s != null && s.getBatch() != null && s.getBatch().getCourse() != null)
                    ? s.getBatch().getCourse().getCourseName() : "-";
            Integer bNum = (s != null && s.getBatch() != null) ? s.getBatch().getBatchNumber() : null;

            return DailyAttendanceReportItemDto.builder()
                    .attendanceId(a.getId())
                    .studentId(s != null ? s.getId() : null)
                    .studentCode(s != null ? s.getStudentCode() : "-")
                    .studentName(s != null ? s.getFullName() : "-")
                    .courseName(cName)
                    .batchNumber(bNum)
                    .programType(a.getProgramType() != null ? a.getProgramType().name() : "-")
                    .attendanceDate(a.getAttendanceDate())
                    .status(a.getStatus() != null ? a.getStatus().name() : "-")
                    .remarks(a.getRemarks())
                    .build();
        }).collect(Collectors.toList());
    }

    // 4. Monthly Attendance & Low Attendance
    private List<MonthlyAttendanceReportItemDto> fetchMonthlyAttendance(ReportFilterRequest filter, Double maxPercentageThreshold) {
        LocalDate startDate;
        LocalDate endDate;

        if (filter.getMonthYear() != null && !filter.getMonthYear().isBlank()) {
            YearMonth ym = YearMonth.parse(filter.getMonthYear());
            startDate = ym.atDay(1);
            endDate = ym.atEndOfMonth();
        } else if (filter.getFromDate() != null && filter.getToDate() != null) {
            startDate = filter.getFromDate();
            endDate = filter.getToDate();
        } else {
            YearMonth currentYm = YearMonth.now();
            startDate = currentYm.atDay(1);
            endDate = currentYm.atEndOfMonth();
        }

        String monthLabel = startDate.format(DateTimeFormatter.ofPattern("MMM yyyy"));

        List<Object[]> rows = attendanceRepository.aggregateStudentAttendanceSummary(
                filter.getCourseId(),
                filter.getBatchId(),
                startDate,
                endDate
        );

        List<MonthlyAttendanceReportItemDto> list = new ArrayList<>();
        for (Object[] row : rows) {
            Long studentId = ((Number) row[0]).longValue();
            String sCode = (String) row[1];
            String sName = (String) row[2];
            String cName = (String) row[3];
            Integer bNum = row[4] != null ? ((Number) row[4]).intValue() : null;
            long present = ((Number) row[5]).longValue();
            long absent = ((Number) row[6]).longValue();
            long leave = ((Number) row[7]).longValue();

            long working = present + absent + leave;
            double percentage = 100.0;
            if (present + absent > 0) {
                percentage = Math.round((present * 100.0 / (present + absent)) * 100.0) / 100.0;
            }

            if (maxPercentageThreshold != null && percentage >= maxPercentageThreshold) {
                continue;
            }

            // Optional search filter
            if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
                String q = filter.getSearch().toLowerCase();
                if (!sCode.toLowerCase().contains(q) && !sName.toLowerCase().contains(q)) {
                    continue;
                }
            }

            list.add(MonthlyAttendanceReportItemDto.builder()
                    .studentId(studentId)
                    .studentCode(sCode)
                    .studentName(sName)
                    .courseName(cName)
                    .batchNumber(bNum)
                    .monthYear(monthLabel)
                    .workingDays(working)
                    .presentCount(present)
                    .absentCount(absent)
                    .leaveCount(leave)
                    .attendancePercentage(percentage)
                    .build());
        }

        list.sort(Comparator.comparing(MonthlyAttendanceReportItemDto::getAttendancePercentage)
                .thenComparing(MonthlyAttendanceReportItemDto::getStudentCode));

        return list;
    }

    // 5. Job Guarantee Attendance
    private List<MonthlyAttendanceReportItemDto> fetchJobGuaranteeAttendance(ReportFilterRequest filter) {
        LocalDate startDate = filter.getFromDate() != null ? filter.getFromDate() : LocalDate.now().minusMonths(1);
        LocalDate endDate = filter.getToDate() != null ? filter.getToDate() : LocalDate.now();

        List<Attendance> records = attendanceRepository.searchAttendanceRecords(
                null,
                filter.getCourseId(),
                filter.getBatchId(),
                ProgramType.JOB_GUARANTEE,
                null,
                startDate,
                endDate,
                filter.getSearch()
        );

        Map<Student, List<Attendance>> byStudent = records.stream()
                .filter(a -> a.getStudent() != null)
                .collect(Collectors.groupingBy(Attendance::getStudent));

        List<MonthlyAttendanceReportItemDto> result = new ArrayList<>();
        for (Map.Entry<Student, List<Attendance>> entry : byStudent.entrySet()) {
            Student s = entry.getKey();
            List<Attendance> attList = entry.getValue();

            long present = attList.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
            long absent = attList.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
            long leave = attList.stream().filter(a -> a.getStatus() == AttendanceStatus.LEAVE).count();
            long working = present + absent + leave;

            double percentage = 100.0;
            if (present + absent > 0) {
                percentage = Math.round((present * 100.0 / (present + absent)) * 100.0) / 100.0;
            }

            String cName = (s.getBatch() != null && s.getBatch().getCourse() != null)
                    ? s.getBatch().getCourse().getCourseName() : "-";
            Integer bNum = (s.getBatch() != null) ? s.getBatch().getBatchNumber() : null;

            result.add(MonthlyAttendanceReportItemDto.builder()
                    .studentId(s.getId())
                    .studentCode(s.getStudentCode())
                    .studentName(s.getFullName())
                    .courseName(cName)
                    .batchNumber(bNum)
                    .monthYear(startDate + " to " + endDate)
                    .workingDays(working)
                    .presentCount(present)
                    .absentCount(absent)
                    .leaveCount(leave)
                    .attendancePercentage(percentage)
                    .build());
        }

        result.sort(Comparator.comparing(MonthlyAttendanceReportItemDto::getStudentCode));
        return result;
    }

    // 6. Exam Results
    private List<ExamResultReportItemDto> fetchExamResults(ReportFilterRequest filter, Double maxPercentageThreshold) {
        AttemptResult resultFilter = null;
        if ("PASSED".equalsIgnoreCase(filter.getExamResult()) || "PASS".equalsIgnoreCase(filter.getExamResult())) {
            resultFilter = AttemptResult.PASS;
        } else if ("FAILED".equalsIgnoreCase(filter.getExamResult()) || "FAIL".equalsIgnoreCase(filter.getExamResult())) {
            resultFilter = AttemptResult.FAIL;
        }

        List<ExamAttempt> attempts = examAttemptRepository.searchExamAttempts(
                filter.getExamId(),
                filter.getCourseId(),
                filter.getBatchId(),
                resultFilter,
                filter.getSearch()
        );

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");

        return attempts.stream()
                .filter(a -> a.getStatus() == AttemptStatus.SUBMITTED || a.getStatus() == AttemptStatus.EVALUATED)
                .filter(a -> {
                    if (maxPercentageThreshold != null) {
                        double p = a.getPercentage() != null ? a.getPercentage().doubleValue() : 0.0;
                        return p < maxPercentageThreshold || a.getResult() == AttemptResult.FAIL;
                    }
                    return true;
                })
                .map(a -> {
                    Student s = a.getStudent();
                    OnlineExam e = a.getOnlineExam();
                    String cName = (s != null && s.getBatch() != null && s.getBatch().getCourse() != null)
                            ? s.getBatch().getCourse().getCourseName()
                            : (e != null && e.getCourse() != null ? e.getCourse().getCourseName() : "-");
                    Integer bNum = (s != null && s.getBatch() != null) ? s.getBatch().getBatchNumber() : null;

                    String submittedStr = a.getSubmittedAt() != null ? a.getSubmittedAt().format(dtf) : "-";
                    Double score = a.getScore() != null ? a.getScore().doubleValue() : 0.0;
                    Integer maxMarks = (e != null && e.getMaxMarks() != null) ? e.getMaxMarks().intValue() : 100;
                    Double pct = a.getPercentage() != null ? a.getPercentage().doubleValue() : 0.0;

                    return ExamResultReportItemDto.builder()
                            .attemptId(a.getId())
                            .studentId(s != null ? s.getId() : null)
                            .studentCode(s != null ? s.getStudentCode() : "-")
                            .studentName(s != null ? s.getFullName() : "-")
                            .courseName(cName)
                            .batchNumber(bNum)
                            .examTitle(e != null ? e.getExamName() : "-")
                            .score(score)
                            .maxMarks(maxMarks)
                            .percentage(pct)
                            .result(a.getResult() != null ? a.getResult().name() : "-")
                            .submittedAt(submittedStr)
                            .build();
                }).collect(Collectors.toList());
    }

    // 7. Student Exam Performance
    private List<ExamPerformanceReportItemDto> fetchStudentExamPerformance(ReportFilterRequest filter) {
        List<ExamAttempt> attempts = examAttemptRepository.searchExamAttempts(
                filter.getExamId(),
                filter.getCourseId(),
                filter.getBatchId(),
                null,
                filter.getSearch()
        );

        Map<Student, List<ExamAttempt>> byStudent = attempts.stream()
                .filter(a -> a.getStudent() != null)
                .collect(Collectors.groupingBy(ExamAttempt::getStudent));

        List<ExamPerformanceReportItemDto> result = new ArrayList<>();

        for (Map.Entry<Student, List<ExamAttempt>> entry : byStudent.entrySet()) {
            Student s = entry.getKey();
            List<ExamAttempt> studentAttempts = entry.getValue();

            long totalExams = studentAttempts.size();
            long passed = studentAttempts.stream().filter(a -> a.getResult() == AttemptResult.PASS).count();
            long failed = studentAttempts.stream().filter(a -> a.getResult() == AttemptResult.FAIL).count();

            double avgPercentage = studentAttempts.stream()
                    .mapToDouble(a -> a.getPercentage() != null ? a.getPercentage().doubleValue() : 0.0)
                    .average()
                    .orElse(0.0);
            avgPercentage = Math.round(avgPercentage * 100.0) / 100.0;

            String cName = (s.getBatch() != null && s.getBatch().getCourse() != null)
                    ? s.getBatch().getCourse().getCourseName() : "-";
            Integer bNum = (s.getBatch() != null) ? s.getBatch().getBatchNumber() : null;

            result.add(ExamPerformanceReportItemDto.builder()
                    .studentId(s.getId())
                    .studentCode(s.getStudentCode())
                    .studentName(s.getFullName())
                    .courseName(cName)
                    .batchNumber(bNum)
                    .totalExamsAttempted(totalExams)
                    .averagePercentage(avgPercentage)
                    .passedCount(passed)
                    .failedCount(failed)
                    .build());
        }

        result.sort(Comparator.comparing(ExamPerformanceReportItemDto::getAveragePercentage).reversed());
        return result;
    }

    // 8. Fee Summary
    private List<FeeSummaryReportItemDto> fetchFeeSummary(ReportFilterRequest filter) {
        Page<StudentFee> feesPage = studentFeeRepository.searchFees(
                filter.getSearch(),
                filter.getCourseId(),
                filter.getBatchId(),
                null,
                filter.getFeeStatus(),
                PageRequest.of(0, 100000, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        return feesPage.getContent().stream().map(sf -> {
            Student s = sf.getStudent();
            String cName = sf.getCourse() != null ? sf.getCourse().getCourseName() :
                    (s != null && s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getCourseName() : "-");
            Integer bNum = sf.getBatch() != null ? sf.getBatch().getBatchNumber() :
                    (s != null && s.getBatch() != null ? s.getBatch().getBatchNumber() : null);

            BigDecimal totalFee = sf.getOriginalAmount() != null ? sf.getOriginalAmount() : sf.getTotalFee();
            BigDecimal discount = sf.getDiscountAmount() != null ? sf.getDiscountAmount() : sf.getDiscount();
            BigDecimal finalPayable = sf.getFinalAmount() != null ? sf.getFinalAmount() : sf.getFinalFee();
            BigDecimal paid = sf.getPaidAmount() != null ? sf.getPaidAmount() : BigDecimal.ZERO;
            BigDecimal balance = sf.getBalanceAmount() != null ? sf.getBalanceAmount() : BigDecimal.ZERO;

            return FeeSummaryReportItemDto.builder()
                    .feeId(sf.getId())
                    .studentId(s != null ? s.getId() : null)
                    .studentCode(s != null ? s.getStudentCode() : "-")
                    .studentName(s != null ? s.getFullName() : "-")
                    .courseName(cName)
                    .batchNumber(bNum)
                    .feeType(sf.getFeeType() != null ? sf.getFeeType().name() : "COURSE_FEE")
                    .totalFee(totalFee != null ? totalFee : BigDecimal.ZERO)
                    .discountAmount(discount != null ? discount : BigDecimal.ZERO)
                    .finalPayable(finalPayable != null ? finalPayable : BigDecimal.ZERO)
                    .paidAmount(paid)
                    .outstandingBalance(balance)
                    .dueDate(sf.getDueDate())
                    .status(sf.getStatus() != null ? sf.getStatus().name() : "-")
                    .build();
        }).collect(Collectors.toList());
    }

    // 9. Payment Collection
    private List<PaymentCollectionReportItemDto> fetchPaymentCollection(ReportFilterRequest filter) {
        Page<Payment> paymentPage = paymentRepository.searchPayments(
                filter.getSearch(),
                filter.getCourseId(),
                filter.getBatchId(),
                filter.getPaymentMethod(),
                null,
                filter.getFromDate(),
                filter.getToDate(),
                PageRequest.of(0, 100000, Sort.by(Sort.Direction.DESC, "paymentDate"))
        );

        return paymentPage.getContent().stream().map(p -> {
            Student s = p.getStudent();
            StudentFee sf = p.getStudentFee();
            String cName = (sf != null && sf.getCourse() != null) ? sf.getCourse().getCourseName() :
                    (s != null && s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getCourseName() : "-");
            Integer bNum = (sf != null && sf.getBatch() != null) ? sf.getBatch().getBatchNumber() :
                    (s != null && s.getBatch() != null ? s.getBatch().getBatchNumber() : null);

            return PaymentCollectionReportItemDto.builder()
                    .paymentId(p.getId())
                    .receiptNumber(p.getReceiptNumber())
                    .paymentDate(p.getPaymentDate())
                    .studentId(s != null ? s.getId() : null)
                    .studentCode(s != null ? s.getStudentCode() : "-")
                    .studentName(s != null ? s.getFullName() : "-")
                    .courseName(cName)
                    .batchNumber(bNum)
                    .amount(p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                    .paymentMethod(p.getPaymentMethod() != null ? p.getPaymentMethod().name() : "-")
                    .status(p.getStatus() != null ? p.getStatus().name() : "-")
                    .transactionReference(p.getTransactionReference())
                    .build();
        }).collect(Collectors.toList());
    }

    // 10. Outstanding & Overdue Fees
    private List<OutstandingFeeReportItemDto> fetchOutstandingFees(ReportFilterRequest filter, boolean onlyOverdue) {
        Page<StudentFee> feesPage = studentFeeRepository.searchFees(
                filter.getSearch(),
                filter.getCourseId(),
                filter.getBatchId(),
                null,
                filter.getFeeStatus(),
                PageRequest.of(0, 100000, Sort.by(Sort.Direction.ASC, "dueDate"))
        );

        LocalDate today = LocalDate.now();

        return feesPage.getContent().stream()
                .filter(sf -> sf.getStatus() != FeeStatus.PAID && sf.getStatus() != FeeStatus.CANCELLED)
                .filter(sf -> sf.getBalanceAmount() != null && sf.getBalanceAmount().compareTo(BigDecimal.ZERO) > 0)
                .filter(sf -> {
                    if (onlyOverdue) {
                        return sf.getDueDate() != null && sf.getDueDate().isBefore(today);
                    }
                    return true;
                })
                .map(sf -> {
                    Student s = sf.getStudent();
                    String cName = sf.getCourse() != null ? sf.getCourse().getCourseName() :
                            (s != null && s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getCourseName() : "-");
                    Integer bNum = sf.getBatch() != null ? sf.getBatch().getBatchNumber() :
                            (s != null && s.getBatch() != null ? s.getBatch().getBatchNumber() : null);

                    BigDecimal totalPayable = sf.getFinalAmount() != null ? sf.getFinalAmount() : sf.getFinalFee();
                    BigDecimal paid = sf.getPaidAmount() != null ? sf.getPaidAmount() : BigDecimal.ZERO;
                    BigDecimal balance = sf.getBalanceAmount() != null ? sf.getBalanceAmount() : BigDecimal.ZERO;

                    Long daysOverdue = null;
                    if (sf.getDueDate() != null && sf.getDueDate().isBefore(today)) {
                        daysOverdue = ChronoUnit.DAYS.between(sf.getDueDate(), today);
                    }

                    return OutstandingFeeReportItemDto.builder()
                            .feeId(sf.getId())
                            .studentId(s != null ? s.getId() : null)
                            .studentCode(s != null ? s.getStudentCode() : "-")
                            .studentName(s != null ? s.getFullName() : "-")
                            .courseName(cName)
                            .batchNumber(bNum)
                            .totalPayable(totalPayable != null ? totalPayable : BigDecimal.ZERO)
                            .paidAmount(paid)
                            .outstandingAmount(balance)
                            .dueDate(sf.getDueDate())
                            .daysOverdue(daysOverdue)
                            .status(sf.getStatus() != null ? sf.getStatus().name() : "-")
                            .build();
                }).collect(Collectors.toList());
    }

    // 11. Batch Summaries
    private List<BatchSummaryReportItemDto> fetchBatchSummaries(ReportFilterRequest filter) {
        List<Batch> batches = batchRepository.findAll();

        return batches.stream()
                .filter(b -> filter.getCourseId() == null || (b.getCourse() != null && b.getCourse().getId().equals(filter.getCourseId())))
                .filter(b -> filter.getBatchId() == null || b.getId().equals(filter.getBatchId()))
                .map(b -> {
                    List<Student> students = studentRepository.findByBatchId(b.getId());
                    long total = students.size();
                    long active = students.stream().filter(s -> s.getStatus() == StudentStatus.ACTIVE).count();
                    long completed = students.stream().filter(s -> s.getStatus() == StudentStatus.COMPLETED).count();
                    long dropped = students.stream().filter(s -> s.getStatus() == StudentStatus.DROPPED).count();
                    long jg = students.stream().filter(s -> Boolean.TRUE.equals(s.getJobGuarantee())).count();

                    return BatchSummaryReportItemDto.builder()
                            .batchId(b.getId())
                            .batchNumber(b.getBatchNumber())
                            .batchName(b.getBatchName())
                            .courseName(b.getCourse() != null ? b.getCourse().getCourseName() : "-")
                            .batchStatus(b.getStatus() != null ? b.getStatus().name() : "-")
                            .startDate(b.getStartDate())
                            .endDate(b.getEndDate())
                            .totalStudents(total)
                            .activeStudents(active)
                            .completedStudents(completed)
                            .droppedStudents(dropped)
                            .jobGuaranteeStudents(jg)
                            .build();
                }).collect(Collectors.toList());
    }

    // 12. Course Summaries
    private List<CourseSummaryReportItemDto> fetchCourseSummaries(ReportFilterRequest filter) {
        List<Course> courses = courseRepository.findAll();

        return courses.stream()
                .filter(c -> filter.getCourseId() == null || c.getId().equals(filter.getCourseId()))
                .map(c -> {
                    List<Batch> batches = batchRepository.findByCourseId(c.getId());
                    long totalBatches = batches.size();
                    long activeBatches = batches.stream().filter(b -> b.getStatus() == BatchStatus.ACTIVE).count();

                    long totalStudents = 0;
                    long activeStudents = 0;
                    long completedStudents = 0;
                    long jgStudents = 0;

                    for (Batch b : batches) {
                        List<Student> students = studentRepository.findByBatchId(b.getId());
                        totalStudents += students.size();
                        activeStudents += students.stream().filter(s -> s.getStatus() == StudentStatus.ACTIVE).count();
                        completedStudents += students.stream().filter(s -> s.getStatus() == StudentStatus.COMPLETED).count();
                        jgStudents += students.stream().filter(s -> Boolean.TRUE.equals(s.getJobGuarantee())).count();
                    }

                    return CourseSummaryReportItemDto.builder()
                            .courseId(c.getId())
                            .courseName(c.getCourseName())
                            .active(c.getActive())
                            .totalBatches(totalBatches)
                            .activeBatches(activeBatches)
                            .totalStudents(totalStudents)
                            .activeStudents(activeStudents)
                            .completedStudents(completedStudents)
                            .jobGuaranteeStudents(jgStudents)
                            .build();
                }).collect(Collectors.toList());
    }

    // Summary calculation
    private ReportSummaryDto calculateSummary(ReportType type, List<?> allData, ReportFilterRequest filter) {
        int total = allData.size();

        switch (type) {
            case STUDENT_MASTER:
            case COURSE_WISE_STUDENT:
            case BATCH_WISE_STUDENT: {
                List<StudentReportItemDto> items = (List<StudentReportItemDto>) allData;
                long active = items.stream().filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus())).count();
                long completed = items.stream().filter(s -> "COMPLETED".equalsIgnoreCase(s.getStatus())).count();
                long jg = items.stream().filter(s -> Boolean.TRUE.equals(s.getJobGuarantee())).count();
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Active Students")
                        .primaryMetricValue(String.valueOf(active))
                        .secondaryMetricLabel("Completed Students")
                        .secondaryMetricValue(String.valueOf(completed))
                        .tertiaryMetricLabel("Job Guarantee")
                        .tertiaryMetricValue(String.valueOf(jg))
                        .build();
            }
            case JOB_GUARANTEE_STUDENT: {
                List<JobGuaranteeReportItemDto> items = (List<JobGuaranteeReportItemDto>) allData;
                long active = items.stream().filter(s -> "ACTIVE".equalsIgnoreCase(s.getJobGuaranteeStatus())).count();
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Total JG Candidates")
                        .primaryMetricValue(String.valueOf(total))
                        .secondaryMetricLabel("Active In Program")
                        .secondaryMetricValue(String.valueOf(active))
                        .build();
            }
            case DAILY_ATTENDANCE: {
                List<DailyAttendanceReportItemDto> items = (List<DailyAttendanceReportItemDto>) allData;
                long present = items.stream().filter(a -> "PRESENT".equalsIgnoreCase(a.getStatus())).count();
                long absent = items.stream().filter(a -> "ABSENT".equalsIgnoreCase(a.getStatus())).count();
                long leave = items.stream().filter(a -> "LEAVE".equalsIgnoreCase(a.getStatus())).count();
                double pct = (present + absent > 0) ? (present * 100.0 / (present + absent)) : 100.0;
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Present Today")
                        .primaryMetricValue(String.valueOf(present))
                        .secondaryMetricLabel("Absent Today")
                        .secondaryMetricValue(String.valueOf(absent))
                        .tertiaryMetricLabel("On Leave")
                        .tertiaryMetricValue(String.valueOf(leave))
                        .quaternaryMetricLabel("Attendance Rate")
                        .quaternaryMetricValue(String.format("%.1f%%", pct))
                        .build();
            }
            case MONTHLY_ATTENDANCE:
            case LOW_ATTENDANCE:
            case JOB_GUARANTEE_ATTENDANCE: {
                List<MonthlyAttendanceReportItemDto> items = (List<MonthlyAttendanceReportItemDto>) allData;
                double avgPct = items.stream().mapToDouble(MonthlyAttendanceReportItemDto::getAttendancePercentage).average().orElse(0.0);
                long totalPresent = items.stream().mapToLong(MonthlyAttendanceReportItemDto::getPresentCount).sum();
                long totalAbsent = items.stream().mapToLong(MonthlyAttendanceReportItemDto::getAbsentCount).sum();
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Average Attendance")
                        .primaryMetricValue(String.format("%.1f%%", avgPct))
                        .secondaryMetricLabel("Total Present")
                        .secondaryMetricValue(String.valueOf(totalPresent))
                        .tertiaryMetricLabel("Total Absent")
                        .tertiaryMetricValue(String.valueOf(totalAbsent))
                        .build();
            }
            case EXAM_RESULT:
            case LOW_EXAM_PERFORMANCE: {
                List<ExamResultReportItemDto> items = (List<ExamResultReportItemDto>) allData;
                long passed = items.stream().filter(e -> "PASSED".equalsIgnoreCase(e.getResult()) || "PASS".equalsIgnoreCase(e.getResult())).count();
                long failed = items.stream().filter(e -> "FAILED".equalsIgnoreCase(e.getResult()) || "FAIL".equalsIgnoreCase(e.getResult())).count();
                double avgScore = items.stream().mapToDouble(ExamResultReportItemDto::getPercentage).average().orElse(0.0);
                double passRate = total > 0 ? (passed * 100.0 / total) : 0.0;
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Pass Rate")
                        .primaryMetricValue(String.format("%.1f%%", passRate))
                        .secondaryMetricLabel("Average Percentage")
                        .secondaryMetricValue(String.format("%.1f%%", avgScore))
                        .tertiaryMetricLabel("Passed Attempts")
                        .tertiaryMetricValue(String.valueOf(passed))
                        .quaternaryMetricLabel("Failed Attempts")
                        .quaternaryMetricValue(String.valueOf(failed))
                        .build();
            }
            case STUDENT_EXAM_PERFORMANCE: {
                List<ExamPerformanceReportItemDto> items = (List<ExamPerformanceReportItemDto>) allData;
                double avgAll = items.stream().mapToDouble(ExamPerformanceReportItemDto::getAveragePercentage).average().orElse(0.0);
                long totalExams = items.stream().mapToLong(ExamPerformanceReportItemDto::getTotalExamsAttempted).sum();
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Examinees")
                        .primaryMetricValue(String.valueOf(total))
                        .secondaryMetricLabel("Overall Average")
                        .secondaryMetricValue(String.format("%.1f%%", avgAll))
                        .tertiaryMetricLabel("Total Exams Taken")
                        .tertiaryMetricValue(String.valueOf(totalExams))
                        .build();
            }
            case FEE_SUMMARY: {
                List<FeeSummaryReportItemDto> items = (List<FeeSummaryReportItemDto>) allData;
                BigDecimal totalBilled = items.stream().map(FeeSummaryReportItemDto::getFinalPayable).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal totalPaid = items.stream().map(FeeSummaryReportItemDto::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal totalBal = items.stream().map(FeeSummaryReportItemDto::getOutstandingBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Total Payable")
                        .primaryMetricValue("₹" + totalBilled.setScale(2, RoundingMode.HALF_UP))
                        .secondaryMetricLabel("Collected")
                        .secondaryMetricValue("₹" + totalPaid.setScale(2, RoundingMode.HALF_UP))
                        .tertiaryMetricLabel("Outstanding Balance")
                        .tertiaryMetricValue("₹" + totalBal.setScale(2, RoundingMode.HALF_UP))
                        .build();
            }
            case PAYMENT_COLLECTION: {
                List<PaymentCollectionReportItemDto> items = (List<PaymentCollectionReportItemDto>) allData;
                BigDecimal totalAmount = items.stream().map(PaymentCollectionReportItemDto::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Total Collections")
                        .primaryMetricValue("₹" + totalAmount.setScale(2, RoundingMode.HALF_UP))
                        .secondaryMetricLabel("Transactions")
                        .secondaryMetricValue(String.valueOf(total))
                        .build();
            }
            case OUTSTANDING_FEES:
            case OVERDUE_FEES: {
                List<OutstandingFeeReportItemDto> items = (List<OutstandingFeeReportItemDto>) allData;
                BigDecimal totalPending = items.stream().map(OutstandingFeeReportItemDto::getOutstandingAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                long maxDays = items.stream().mapToLong(o -> o.getDaysOverdue() != null ? o.getDaysOverdue() : 0).max().orElse(0);
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Total Overdue Balance")
                        .primaryMetricValue("₹" + totalPending.setScale(2, RoundingMode.HALF_UP))
                        .secondaryMetricLabel("Accounts with Balance")
                        .secondaryMetricValue(String.valueOf(total))
                        .tertiaryMetricLabel("Max Days Overdue")
                        .tertiaryMetricValue(maxDays > 0 ? maxDays + " days" : "0 days")
                        .build();
            }
            case BATCH_SUMMARY: {
                List<BatchSummaryReportItemDto> items = (List<BatchSummaryReportItemDto>) allData;
                long totalStudents = items.stream().mapToLong(BatchSummaryReportItemDto::getTotalStudents).sum();
                long activeStudents = items.stream().mapToLong(BatchSummaryReportItemDto::getActiveStudents).sum();
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Total Batches")
                        .primaryMetricValue(String.valueOf(total))
                        .secondaryMetricLabel("Total Enrolled")
                        .secondaryMetricValue(String.valueOf(totalStudents))
                        .tertiaryMetricLabel("Active Students")
                        .tertiaryMetricValue(String.valueOf(activeStudents))
                        .build();
            }
            case COURSE_SUMMARY: {
                List<CourseSummaryReportItemDto> items = (List<CourseSummaryReportItemDto>) allData;
                long totalBatches = items.stream().mapToLong(CourseSummaryReportItemDto::getTotalBatches).sum();
                long totalStudents = items.stream().mapToLong(CourseSummaryReportItemDto::getTotalStudents).sum();
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Total Courses")
                        .primaryMetricValue(String.valueOf(total))
                        .secondaryMetricLabel("Total Batches")
                        .secondaryMetricValue(String.valueOf(totalBatches))
                        .tertiaryMetricLabel("Total Enrollments")
                        .tertiaryMetricValue(String.valueOf(totalStudents))
                        .build();
            }
            case ELIGIBILITY_REPORT: {
                List<com.rbg.institute.dto.eligibility.StudentEligibilityDto> items = (List<com.rbg.institute.dto.eligibility.StudentEligibilityDto>) allData;
                long eligible = items.stream().filter(com.rbg.institute.dto.eligibility.StudentEligibilityDto::isOverallEligible).count();
                long notEligible = items.size() - eligible;
                return ReportSummaryDto.builder()
                        .totalRecords(total)
                        .primaryMetricLabel("Eligible Students")
                        .primaryMetricValue(String.valueOf(eligible))
                        .secondaryMetricLabel("Not Eligible")
                        .secondaryMetricValue(String.valueOf(notEligible))
                        .tertiaryMetricLabel("Eligibility Rate")
                        .tertiaryMetricValue(total > 0 ? String.format("%.1f%%", eligible * 100.0 / total) : "100%")
                        .build();
            }
            default:
                return ReportSummaryDto.builder().totalRecords(total).build();
        }
    }

    private Map<String, String> buildAppliedFilters(ReportType type, ReportFilterRequest filter) {
        Map<String, String> map = new LinkedHashMap<>();

        if (filter.getCourseId() != null) {
            courseRepository.findById(filter.getCourseId())
                    .ifPresent(c -> map.put("Course", c.getCourseName()));
        }
        if (filter.getBatchId() != null) {
            batchRepository.findById(filter.getBatchId())
                    .ifPresent(b -> map.put("Batch", "Batch " + b.getBatchNumber()));
        }
        if (filter.getStudentStatus() != null) {
            map.put("Status", filter.getStudentStatus().name());
        }
        if (filter.getJobGuarantee() != null) {
            map.put("Job Guarantee", filter.getJobGuarantee() ? "Yes" : "No");
        }
        if (filter.getProgramType() != null) {
            map.put("Program", filter.getProgramType().name());
        }
        if (filter.getAttendanceDate() != null) {
            map.put("Date", filter.getAttendanceDate().toString());
        }
        if (filter.getMonthYear() != null && !filter.getMonthYear().isBlank()) {
            map.put("Month", filter.getMonthYear());
        }
        if (filter.getFromDate() != null) {
            map.put("From Date", filter.getFromDate().toString());
        }
        if (filter.getToDate() != null) {
            map.put("To Date", filter.getToDate().toString());
        }
        if (filter.getPaymentMethod() != null) {
            map.put("Payment Method", filter.getPaymentMethod().name());
        }
        if (filter.getFeeStatus() != null) {
            map.put("Fee Status", filter.getFeeStatus().name());
        }
        if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
            map.put("Search", filter.getSearch());
        }

        return map;
    }

    // Excel Column Definitions
    private List<ExcelColumn<StudentReportItemDto>> getStudentColumns() {
        return List.of(
                ExcelColumn.text("Student ID", StudentReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", StudentReportItemDto::getStudentName),
                ExcelColumn.text("Phone", StudentReportItemDto::getPhone),
                ExcelColumn.text("Email", StudentReportItemDto::getEmail),
                ExcelColumn.text("Course", StudentReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", StudentReportItemDto::getBatchNumber),
                ExcelColumn.text("Qualification", StudentReportItemDto::getQualification),
                ExcelColumn.text("Stream", StudentReportItemDto::getStream),
                ExcelColumn.integer("Passed Out", StudentReportItemDto::getPassedOutYear),
                ExcelColumn.bool("Job Guarantee", StudentReportItemDto::getJobGuarantee),
                ExcelColumn.text("Status", StudentReportItemDto::getStatus)
        );
    }

    private List<ExcelColumn<JobGuaranteeReportItemDto>> getJobGuaranteeColumns() {
        return List.of(
                ExcelColumn.text("Student ID", JobGuaranteeReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", JobGuaranteeReportItemDto::getStudentName),
                ExcelColumn.text("Phone", JobGuaranteeReportItemDto::getPhone),
                ExcelColumn.text("Email", JobGuaranteeReportItemDto::getEmail),
                ExcelColumn.text("Main Course", JobGuaranteeReportItemDto::getMainCourseName),
                ExcelColumn.integer("Main Batch", JobGuaranteeReportItemDto::getMainBatchNumber),
                ExcelColumn.text("JG Status", JobGuaranteeReportItemDto::getJobGuaranteeStatus),
                ExcelColumn.date("Enrollment Date", JobGuaranteeReportItemDto::getEnrollmentDate),
                ExcelColumn.date("Start Date", JobGuaranteeReportItemDto::getStartDate)
        );
    }

    private List<ExcelColumn<DailyAttendanceReportItemDto>> getDailyAttendanceColumns() {
        return List.of(
                ExcelColumn.text("Student ID", DailyAttendanceReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", DailyAttendanceReportItemDto::getStudentName),
                ExcelColumn.text("Course", DailyAttendanceReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", DailyAttendanceReportItemDto::getBatchNumber),
                ExcelColumn.text("Program", DailyAttendanceReportItemDto::getProgramType),
                ExcelColumn.date("Date", DailyAttendanceReportItemDto::getAttendanceDate),
                ExcelColumn.text("Status", DailyAttendanceReportItemDto::getStatus),
                ExcelColumn.text("Remarks", DailyAttendanceReportItemDto::getRemarks)
        );
    }

    private List<ExcelColumn<MonthlyAttendanceReportItemDto>> getMonthlyAttendanceColumns() {
        return List.of(
                ExcelColumn.text("Student ID", MonthlyAttendanceReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", MonthlyAttendanceReportItemDto::getStudentName),
                ExcelColumn.text("Course", MonthlyAttendanceReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", MonthlyAttendanceReportItemDto::getBatchNumber),
                ExcelColumn.text("Period", MonthlyAttendanceReportItemDto::getMonthYear),
                ExcelColumn.integer("Working Days", MonthlyAttendanceReportItemDto::getWorkingDays),
                ExcelColumn.integer("Present", MonthlyAttendanceReportItemDto::getPresentCount),
                ExcelColumn.integer("Absent", MonthlyAttendanceReportItemDto::getAbsentCount),
                ExcelColumn.integer("Leave", MonthlyAttendanceReportItemDto::getLeaveCount),
                ExcelColumn.percentage("Attendance %", MonthlyAttendanceReportItemDto::getAttendancePercentage)
        );
    }

    private List<ExcelColumn<ExamResultReportItemDto>> getExamResultColumns() {
        return List.of(
                ExcelColumn.text("Student ID", ExamResultReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", ExamResultReportItemDto::getStudentName),
                ExcelColumn.text("Course", ExamResultReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", ExamResultReportItemDto::getBatchNumber),
                ExcelColumn.text("Exam", ExamResultReportItemDto::getExamTitle),
                ExcelColumn.decimal("Score", ExamResultReportItemDto::getScore),
                ExcelColumn.integer("Max Marks", ExamResultReportItemDto::getMaxMarks),
                ExcelColumn.percentage("Percentage", ExamResultReportItemDto::getPercentage),
                ExcelColumn.text("Result", ExamResultReportItemDto::getResult),
                ExcelColumn.text("Submitted At", ExamResultReportItemDto::getSubmittedAt)
        );
    }

    private List<ExcelColumn<ExamPerformanceReportItemDto>> getExamPerformanceColumns() {
        return List.of(
                ExcelColumn.text("Student ID", ExamPerformanceReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", ExamPerformanceReportItemDto::getStudentName),
                ExcelColumn.text("Course", ExamPerformanceReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", ExamPerformanceReportItemDto::getBatchNumber),
                ExcelColumn.integer("Exams Attempted", ExamPerformanceReportItemDto::getTotalExamsAttempted),
                ExcelColumn.percentage("Average %", ExamPerformanceReportItemDto::getAveragePercentage),
                ExcelColumn.integer("Passed", ExamPerformanceReportItemDto::getPassedCount),
                ExcelColumn.integer("Failed", ExamPerformanceReportItemDto::getFailedCount)
        );
    }

    private List<ExcelColumn<FeeSummaryReportItemDto>> getFeeSummaryColumns() {
        return List.of(
                ExcelColumn.text("Student ID", FeeSummaryReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", FeeSummaryReportItemDto::getStudentName),
                ExcelColumn.text("Course", FeeSummaryReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", FeeSummaryReportItemDto::getBatchNumber),
                ExcelColumn.text("Fee Type", FeeSummaryReportItemDto::getFeeType),
                ExcelColumn.currency("Total Fee", FeeSummaryReportItemDto::getTotalFee),
                ExcelColumn.currency("Discount", FeeSummaryReportItemDto::getDiscountAmount),
                ExcelColumn.currency("Final Payable", FeeSummaryReportItemDto::getFinalPayable),
                ExcelColumn.currency("Paid Amount", FeeSummaryReportItemDto::getPaidAmount),
                ExcelColumn.currency("Outstanding", FeeSummaryReportItemDto::getOutstandingBalance),
                ExcelColumn.date("Due Date", FeeSummaryReportItemDto::getDueDate),
                ExcelColumn.text("Status", FeeSummaryReportItemDto::getStatus)
        );
    }

    private List<ExcelColumn<PaymentCollectionReportItemDto>> getPaymentColumns() {
        return List.of(
                ExcelColumn.text("Receipt Number", PaymentCollectionReportItemDto::getReceiptNumber),
                ExcelColumn.date("Payment Date", PaymentCollectionReportItemDto::getPaymentDate),
                ExcelColumn.text("Student ID", PaymentCollectionReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", PaymentCollectionReportItemDto::getStudentName),
                ExcelColumn.text("Course", PaymentCollectionReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", PaymentCollectionReportItemDto::getBatchNumber),
                ExcelColumn.currency("Amount", PaymentCollectionReportItemDto::getAmount),
                ExcelColumn.text("Method", PaymentCollectionReportItemDto::getPaymentMethod),
                ExcelColumn.text("Status", PaymentCollectionReportItemDto::getStatus),
                ExcelColumn.text("Reference", PaymentCollectionReportItemDto::getTransactionReference)
        );
    }

    private List<ExcelColumn<OutstandingFeeReportItemDto>> getOutstandingFeeColumns() {
        return List.of(
                ExcelColumn.text("Student ID", OutstandingFeeReportItemDto::getStudentCode),
                ExcelColumn.text("Student Name", OutstandingFeeReportItemDto::getStudentName),
                ExcelColumn.text("Course", OutstandingFeeReportItemDto::getCourseName),
                ExcelColumn.integer("Batch", OutstandingFeeReportItemDto::getBatchNumber),
                ExcelColumn.currency("Total Payable", OutstandingFeeReportItemDto::getTotalPayable),
                ExcelColumn.currency("Paid Amount", OutstandingFeeReportItemDto::getPaidAmount),
                ExcelColumn.currency("Outstanding", OutstandingFeeReportItemDto::getOutstandingAmount),
                ExcelColumn.date("Due Date", OutstandingFeeReportItemDto::getDueDate),
                ExcelColumn.integer("Days Overdue", OutstandingFeeReportItemDto::getDaysOverdue),
                ExcelColumn.text("Status", OutstandingFeeReportItemDto::getStatus)
        );
    }

    private List<ExcelColumn<BatchSummaryReportItemDto>> getBatchSummaryColumns() {
        return List.of(
                ExcelColumn.integer("Batch Number", BatchSummaryReportItemDto::getBatchNumber),
                ExcelColumn.text("Batch Name", BatchSummaryReportItemDto::getBatchName),
                ExcelColumn.text("Course", BatchSummaryReportItemDto::getCourseName),
                ExcelColumn.text("Status", BatchSummaryReportItemDto::getBatchStatus),
                ExcelColumn.date("Start Date", BatchSummaryReportItemDto::getStartDate),
                ExcelColumn.date("End Date", BatchSummaryReportItemDto::getEndDate),
                ExcelColumn.integer("Total Students", BatchSummaryReportItemDto::getTotalStudents),
                ExcelColumn.integer("Active", BatchSummaryReportItemDto::getActiveStudents),
                ExcelColumn.integer("Completed", BatchSummaryReportItemDto::getCompletedStudents),
                ExcelColumn.integer("Dropped", BatchSummaryReportItemDto::getDroppedStudents),
                ExcelColumn.integer("Job Guarantee", BatchSummaryReportItemDto::getJobGuaranteeStudents)
        );
    }

    private List<ExcelColumn<CourseSummaryReportItemDto>> getCourseSummaryColumns() {
        return List.of(
                ExcelColumn.text("Course Name", CourseSummaryReportItemDto::getCourseName),
                ExcelColumn.bool("Active", CourseSummaryReportItemDto::getActive),
                ExcelColumn.integer("Total Batches", CourseSummaryReportItemDto::getTotalBatches),
                ExcelColumn.integer("Active Batches", CourseSummaryReportItemDto::getActiveBatches),
                ExcelColumn.integer("Total Students", CourseSummaryReportItemDto::getTotalStudents),
                ExcelColumn.integer("Active Students", CourseSummaryReportItemDto::getActiveStudents),
                ExcelColumn.integer("Completed", CourseSummaryReportItemDto::getCompletedStudents),
                ExcelColumn.integer("Job Guarantee", CourseSummaryReportItemDto::getJobGuaranteeStudents)
        );
    }
}
