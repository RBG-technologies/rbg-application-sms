package com.rbg.institute.service.impl;

import com.rbg.institute.dto.dashboard.*;
import com.rbg.institute.entity.AuditLog;
import com.rbg.institute.entity.SystemSetting;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.repository.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.DashboardService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DashboardServiceImpl implements DashboardService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final AttendanceRepository attendanceRepository;
    private final OnlineExamRepository onlineExamRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final PaymentRepository paymentRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final SystemSettingRepository systemSettingRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary(DashboardFilterRequest filter, CustomUserDetails userDetails) {
        if (filter == null) {
            filter = new DashboardFilterRequest();
        }
        boolean isSuperAdmin = hasAuthority(userDetails, "ROLE_SUPER_ADMIN");
        boolean canViewStudents = isSuperAdmin || hasAuthority(userDetails, "STUDENT_VIEW");
        boolean canViewAttendance = isSuperAdmin || hasAuthority(userDetails, "ATTENDANCE_VIEW");
        boolean canViewExams = isSuperAdmin || hasAuthority(userDetails, "EXAM_VIEW") || hasAuthority(userDetails, "RESULT_VIEW");
        boolean canViewFees = isSuperAdmin || hasAuthority(userDetails, "FEE_VIEW") || hasAuthority(userDetails, "PAYMENT_VIEW");
        boolean canViewJobGuarantee = isSuperAdmin || hasAuthority(userDetails, "JOB_GUARANTEE_VIEW");

        DashboardSummaryResponse response = new DashboardSummaryResponse();

        if (canViewStudents) {
            response.setStudents(computeStudentKpis(filter));
            response.setCourses(computeCourseKpis());
            response.setBatches(computeBatchKpis(filter));
        }

        if (canViewAttendance) {
            response.setAttendance(computeAttendanceKpi(filter));
        }

        if (canViewJobGuarantee) {
            response.setJobGuarantee(computeJobGuaranteeKpi());
        }

        if (canViewExams) {
            response.setExams(computeExamKpi(filter));
        }

        if (canViewFees) {
            response.setFees(computeFeeKpi(filter));
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public AttendanceAnalyticsResponse getAttendanceAnalytics(DashboardFilterRequest filter) {
        double threshold = getAttendanceThreshold();
        AttendanceKpiDto summary = computeAttendanceKpi(filter);

        // 1. Monthly trend
        List<Object[]> monthlyRows = attendanceRepository.aggregateMonthlyAttendance(
                filter.getCourseId(), filter.getBatchId(), filter.getFromDate(), filter.getToDate()
        );

        // Group by year and month
        Map<String, MonthlyAttendanceDto> monthlyMap = new LinkedHashMap<>();
        for (Object[] row : monthlyRows) {
            Number yearNum = (Number) row[0];
            Number monthNum = (Number) row[1];
            if (yearNum == null || monthNum == null) continue;
            int year = yearNum.intValue();
            int month = monthNum.intValue();
            String key = year + "-" + month;

            MonthlyAttendanceDto dto = monthlyMap.computeIfAbsent(key, k -> {
                String monthLabel = Month.of(month).getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + year;
                return MonthlyAttendanceDto.builder()
                        .monthName(monthLabel)
                        .year(year)
                        .month(month)
                        .present(0)
                        .absent(0)
                        .leave(0)
                        .attendancePercentage(100.0)
                        .build();
            });

            String statusStr = row[2] != null ? row[2].toString() : "";
            long count = ((Number) row[3]).longValue();
            if ("PRESENT".equalsIgnoreCase(statusStr)) {
                dto.setPresent(dto.getPresent() + count);
            } else if ("ABSENT".equalsIgnoreCase(statusStr)) {
                dto.setAbsent(dto.getAbsent() + count);
            } else if ("LEAVE".equalsIgnoreCase(statusStr)) {
                dto.setLeave(dto.getLeave() + count);
            }
        }

        for (MonthlyAttendanceDto m : monthlyMap.values()) {
            m.setAttendancePercentage(calculateAttendancePercentage(m.getPresent(), m.getAbsent()));
        }

        // 2. Low attendance students
        List<Object[]> studentSummaries = attendanceRepository.aggregateStudentAttendanceSummary(
                filter.getCourseId(), filter.getBatchId(), filter.getFromDate(), filter.getToDate()
        );

        List<LowAttendanceStudentDto> lowAttendanceStudents = new ArrayList<>();
        for (Object[] row : studentSummaries) {
            Long studentId = ((Number) row[0]).longValue();
            String studentCode = (String) row[1];
            String studentName = (String) row[2];
            String courseName = (String) row[3];
            Integer batchNumber = row[4] != null ? ((Number) row[4]).intValue() : null;
            long pCount = row[5] != null ? ((Number) row[5]).longValue() : 0;
            long aCount = row[6] != null ? ((Number) row[6]).longValue() : 0;

            Double pct = calculateAttendancePercentage(pCount, aCount);
            boolean below = pct < threshold;

            lowAttendanceStudents.add(LowAttendanceStudentDto.builder()
                    .studentId(studentId)
                    .studentCode(studentCode)
                    .studentName(studentName)
                    .courseName(courseName)
                    .batchNumber(batchNumber)
                    .attendancePercentage(pct)
                    .belowThreshold(below)
                    .threshold(threshold)
                    .build());
        }

        // Sort students with lowest attendance first
        lowAttendanceStudents.sort(Comparator.comparing(LowAttendanceStudentDto::getAttendancePercentage));

        return AttendanceAnalyticsResponse.builder()
                .summary(summary)
                .monthlyTrend(new ArrayList<>(monthlyMap.values()))
                .lowAttendanceStudents(lowAttendanceStudents)
                .threshold(threshold)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public ExamAnalyticsResponse getExamAnalytics(DashboardFilterRequest filter) {
        double passingThreshold = getExamPassingThreshold();
        ExamKpiDto summary = computeExamKpi(filter);

        // 1. Per exam performance
        List<Object[]> perExamRows = examAttemptRepository.aggregatePerExamStats(filter.getCourseId(), filter.getBatchId());
        List<ExamPerformanceItemDto> performanceItems = new ArrayList<>();

        for (Object[] row : perExamRows) {
            Long examId = ((Number) row[0]).longValue();
            String examName = (String) row[1];
            Double avgPct = row[2] != null ? Math.round(((Number) row[2]).doubleValue() * 10.0) / 10.0 : 0.0;
            long passed = row[3] != null ? ((Number) row[3]).longValue() : 0;
            long failed = row[4] != null ? ((Number) row[4]).longValue() : 0;
            long total = row[5] != null ? ((Number) row[5]).longValue() : 0;

            double passPct = total > 0 ? Math.round(((double) passed / total) * 1000.0) / 10.0 : 0.0;
            double failPct = total > 0 ? Math.round(((double) failed / total) * 1000.0) / 10.0 : 0.0;

            performanceItems.add(ExamPerformanceItemDto.builder()
                    .examId(examId)
                    .examName(examName)
                    .averagePercentage(avgPct)
                    .passPercentage(passPct)
                    .failPercentage(failPct)
                    .passedCount(passed)
                    .failedCount(failed)
                    .totalAttempts(total)
                    .build());
        }

        // 2. Low exam performers
        BigDecimal thresholdBd = BigDecimal.valueOf(passingThreshold);
        List<Object[]> lowPerformers = examAttemptRepository.findLowExamPerformers(filter.getCourseId(), filter.getBatchId(), thresholdBd);
        List<LowExamStudentDto> lowList = new ArrayList<>();

        for (Object[] row : lowPerformers) {
            Long studentId = ((Number) row[0]).longValue();
            String studentCode = (String) row[1];
            String studentName = (String) row[2];
            String examName = (String) row[3];
            BigDecimal score = (BigDecimal) row[4];
            BigDecimal percentage = (BigDecimal) row[5];
            String resultStr = row[6] != null ? row[6].toString() : "FAIL";

            lowList.add(LowExamStudentDto.builder()
                    .studentId(studentId)
                    .studentCode(studentCode)
                    .studentName(studentName)
                    .examName(examName)
                    .score(score)
                    .percentage(percentage)
                    .result(resultStr)
                    .passingPercentage(passingThreshold)
                    .build());
        }

        return ExamAnalyticsResponse.builder()
                .summary(summary)
                .examPerformance(performanceItems)
                .lowPerformanceStudents(lowList)
                .passingThreshold(passingThreshold)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public FeeAnalyticsResponse getFeeAnalytics(DashboardFilterRequest filter) {
        FeeKpiDto summary = computeFeeKpi(filter);

        // 1. Monthly collections
        List<Object[]> monthlyRows = paymentRepository.aggregateMonthlyCollections(
                filter.getCourseId(), filter.getBatchId(), filter.getFromDate(), filter.getToDate()
        );

        List<MonthlyCollectionDto> monthlyCollections = new ArrayList<>();
        for (Object[] row : monthlyRows) {
            Number yearNum = (Number) row[0];
            Number monthNum = (Number) row[1];
            if (yearNum == null || monthNum == null) continue;
            int year = yearNum.intValue();
            int month = monthNum.intValue();
            BigDecimal amount = row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO;
            String monthLabel = Month.of(month).getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + year;

            monthlyCollections.add(MonthlyCollectionDto.builder()
                    .monthName(monthLabel)
                    .year(year)
                    .month(month)
                    .amount(amount)
                    .build());
        }

        // 2. Overdue fee items
        List<Object[]> overdueRows = studentFeeRepository.findOverdueFeeItems(filter.getCourseId(), filter.getBatchId());
        List<OverdueFeeItemDto> overdueItems = new ArrayList<>();

        for (Object[] row : overdueRows) {
            Long feeId = ((Number) row[0]).longValue();
            Long studentId = ((Number) row[1]).longValue();
            String studentCode = (String) row[2];
            String studentName = (String) row[3];
            String courseName = (String) row[4];
            Integer batchNumber = row[5] != null ? ((Number) row[5]).intValue() : null;
            BigDecimal finalAmount = (BigDecimal) row[6];
            BigDecimal paidAmount = (BigDecimal) row[7];
            BigDecimal balanceAmount = (BigDecimal) row[8];
            java.time.LocalDate dueDate = (java.time.LocalDate) row[9];
            String statusStr = row[10] != null ? row[10].toString() : "OVERDUE";

            overdueItems.add(OverdueFeeItemDto.builder()
                    .feeId(feeId)
                    .studentId(studentId)
                    .studentCode(studentCode)
                    .studentName(studentName)
                    .courseName(courseName)
                    .batchNumber(batchNumber)
                    .totalPayable(finalAmount)
                    .paidAmount(paidAmount)
                    .outstandingAmount(balanceAmount)
                    .dueDate(dueDate)
                    .status(statusStr)
                    .build());
        }

        return FeeAnalyticsResponse.builder()
                .summary(summary)
                .monthlyCollections(monthlyCollections)
                .overdueFees(overdueItems)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RecentActivityDto> getRecentActivity(int limit) {
        List<AuditLog> logs = auditLogRepository.findTop20ByOrderByCreatedAtDesc();
        if (logs.isEmpty()) {
            return Collections.emptyList();
        }

        Set<Long> userIds = logs.stream()
                .map(AuditLog::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, User> userMap = userIds.isEmpty() ? Collections.emptyMap() :
                userRepository.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, u -> u));

        List<RecentActivityDto> result = new ArrayList<>();
        int count = 0;
        int max = limit > 0 ? limit : 15;

        for (AuditLog log : logs) {
            if (count >= max) break;
            User user = log.getUserId() != null ? userMap.get(log.getUserId()) : null;
            String username = user != null ? user.getUsername() : "System";
            String fullName = user != null ? user.getFullName() : "Automated Process";

            String readableActivity = formatActionReadable(log.getAction(), log.getEntityName(), log.getEntityId());

            result.add(RecentActivityDto.builder()
                    .id(log.getId())
                    .action(log.getAction())
                    .description(readableActivity)
                    .entityName(log.getEntityName())
                    .entityId(log.getEntityId())
                    .username(username)
                    .userFullName(fullName)
                    .timestamp(log.getCreatedAt())
                    .build());
            count++;
        }

        return result;
    }

    private StudentKpiDto computeStudentKpis(DashboardFilterRequest filter) {
        List<Object[]> rows = studentRepository.countStudentsGroupedByStatus(
                filter.getCourseId(), filter.getBatchId(), filter.getStudentStatus(), filter.getJobGuarantee()
        );

        long active = 0;
        long inactive = 0;
        long completed = 0;
        long dropped = 0;
        long placed = 0;
        long total = 0;

        for (Object[] row : rows) {
            String statusStr = row[0] != null ? row[0].toString() : "";
            long count = ((Number) row[1]).longValue();
            total += count;
            if ("ACTIVE".equalsIgnoreCase(statusStr)) active = count;
            else if ("INACTIVE".equalsIgnoreCase(statusStr)) inactive = count;
            else if ("COMPLETED".equalsIgnoreCase(statusStr)) completed = count;
            else if ("DROPPED".equalsIgnoreCase(statusStr)) dropped = count;
            else if ("PLACED".equalsIgnoreCase(statusStr)) placed = count;
        }

        return StudentKpiDto.builder()
                .totalStudents(total)
                .activeStudents(active)
                .inactiveStudents(inactive)
                .completedStudents(completed)
                .droppedStudents(dropped)
                .placedStudents(placed)
                .build();
    }

    private CourseKpiDto computeCourseKpis() {
        long total = courseRepository.count();
        long active = courseRepository.countByActiveTrue();
        long inactive = Math.max(0, total - active);

        List<Object[]> distributionRows = studentRepository.countStudentsByCourse();
        List<CourseStudentCountDto> distribution = new ArrayList<>();
        for (Object[] row : distributionRows) {
            Long courseId = ((Number) row[0]).longValue();
            String courseName = (String) row[1];
            long studentCount = row[2] != null ? ((Number) row[2]).longValue() : 0;
            distribution.add(CourseStudentCountDto.builder()
                    .courseId(courseId)
                    .courseName(courseName)
                    .studentCount(studentCount)
                    .build());
        }

        return CourseKpiDto.builder()
                .totalCourses(total)
                .activeCourses(active)
                .inactiveCourses(inactive)
                .courseDistribution(distribution)
                .build();
    }

    private BatchKpiDto computeBatchKpis(DashboardFilterRequest filter) {
        List<Object[]> statusRows = batchRepository.countBatchesGroupedByStatus(filter.getCourseId());
        long active = 0;
        long planned = 0;
        long completed = 0;
        long cancelled = 0;
        long total = 0;

        for (Object[] row : statusRows) {
            String statusStr = row[0] != null ? row[0].toString() : "";
            long count = ((Number) row[1]).longValue();
            total += count;
            if ("ACTIVE".equalsIgnoreCase(statusStr)) active = count;
            else if ("PLANNED".equalsIgnoreCase(statusStr)) planned = count;
            else if ("COMPLETED".equalsIgnoreCase(statusStr)) completed = count;
            else if ("CANCELLED".equalsIgnoreCase(statusStr)) cancelled = count;
        }

        List<Object[]> summaryRows = batchRepository.getBatchSummariesWithStudentCount(filter.getCourseId());
        List<BatchSummaryItemDto> batchList = new ArrayList<>();
        for (Object[] row : summaryRows) {
            Long batchId = ((Number) row[0]).longValue();
            Integer batchNumber = ((Number) row[1]).intValue();
            String batchName = (String) row[2];
            String courseName = (String) row[3];
            long studentCount = row[4] != null ? ((Number) row[4]).longValue() : 0;
            BatchStatus status = row[5] instanceof BatchStatus ? (BatchStatus) row[5] :
                    BatchStatus.valueOf(row[5].toString());

            batchList.add(BatchSummaryItemDto.builder()
                    .batchId(batchId)
                    .batchNumber(batchNumber)
                    .batchName(batchName)
                    .courseName(courseName)
                    .studentCount(studentCount)
                    .status(status)
                    .build());
        }

        return BatchKpiDto.builder()
                .totalBatches(total)
                .activeBatches(active)
                .plannedBatches(planned)
                .completedBatches(completed)
                .cancelledBatches(cancelled)
                .batchList(batchList)
                .build();
    }

    private AttendanceKpiDto computeAttendanceKpi(DashboardFilterRequest filter) {
        List<Object[]> rows = attendanceRepository.aggregateAttendanceStatusCounts(
                filter.getCourseId(), filter.getBatchId(), null, filter.getFromDate(), filter.getToDate()
        );

        long present = 0;
        long absent = 0;
        long leave = 0;

        for (Object[] row : rows) {
            String statusStr = row[0] != null ? row[0].toString() : "";
            long count = ((Number) row[1]).longValue();
            if ("PRESENT".equalsIgnoreCase(statusStr)) present = count;
            else if ("ABSENT".equalsIgnoreCase(statusStr)) absent = count;
            else if ("LEAVE".equalsIgnoreCase(statusStr)) leave = count;
        }

        Double pct = calculateAttendancePercentage(present, absent);

        return AttendanceKpiDto.builder()
                .overallPercentage(pct)
                .presentCount(present)
                .absentCount(absent)
                .leaveCount(leave)
                .build();
    }

    private JobGuaranteeKpiDto computeJobGuaranteeKpi() {
        List<Object[]> statusRows = studentRepository.countJobGuaranteeStudentsByStatus();
        long active = 0;
        long inactiveOrCompleted = 0;
        long total = 0;

        for (Object[] row : statusRows) {
            String statusStr = row[0] != null ? row[0].toString() : "";
            long count = ((Number) row[1]).longValue();
            total += count;
            if ("ACTIVE".equalsIgnoreCase(statusStr)) {
                active += count;
            } else {
                inactiveOrCompleted += count;
            }
        }

        List<Object[]> courseRows = studentRepository.countJobGuaranteeStudentsByCourse();
        List<JobGuaranteeCourseCountDto> courseDist = new ArrayList<>();
        for (Object[] row : courseRows) {
            String courseName = (String) row[0];
            long count = ((Number) row[1]).longValue();
            courseDist.add(JobGuaranteeCourseCountDto.builder()
                    .courseName(courseName)
                    .studentCount(count)
                    .build());
        }

        return JobGuaranteeKpiDto.builder()
                .totalEnrolled(total)
                .activeEnrolled(active)
                .inactiveCompletedEnrolled(inactiveOrCompleted)
                .courseDistribution(courseDist)
                .build();
    }

    private ExamKpiDto computeExamKpi(DashboardFilterRequest filter) {
        List<Object[]> examStatusRows = onlineExamRepository.countExamsGroupedByStatus(filter.getCourseId(), filter.getBatchId());
        long totalExams = 0;
        long publishedExams = 0;
        long completedExams = 0;

        for (Object[] row : examStatusRows) {
            String statusStr = row[0] != null ? row[0].toString() : "";
            long count = ((Number) row[1]).longValue();
            totalExams += count;
            if ("PUBLISHED".equalsIgnoreCase(statusStr) || "ACTIVE".equalsIgnoreCase(statusStr)) {
                publishedExams += count;
            } else if ("CLOSED".equalsIgnoreCase(statusStr) || "RESULT_PUBLISHED".equalsIgnoreCase(statusStr)) {
                completedExams += count;
            }
        }

        List<Object[]> attemptStats = examAttemptRepository.aggregateExamAttemptStats(filter.getCourseId(), filter.getBatchId());
        Double avgScore = 0.0;
        long passed = 0;
        long failed = 0;

        if (!attemptStats.isEmpty() && attemptStats.get(0) != null) {
            Object[] stats = attemptStats.get(0);
            if (stats[0] != null) {
                avgScore = Math.round(((Number) stats[0]).doubleValue() * 10.0) / 10.0;
            }
            if (stats[1] != null) passed = ((Number) stats[1]).longValue();
            if (stats[2] != null) failed = ((Number) stats[2]).longValue();
        }

        return ExamKpiDto.builder()
                .totalExams(totalExams)
                .publishedExams(publishedExams)
                .completedExams(completedExams)
                .averageScore(avgScore)
                .passedStudents(passed)
                .failedStudents(failed)
                .build();
    }

    private FeeKpiDto computeFeeKpi(DashboardFilterRequest filter) {
        List<Object[]> rows = studentFeeRepository.aggregateFeeKpi(filter.getCourseId(), filter.getBatchId());
        BigDecimal totalFees = BigDecimal.ZERO;
        BigDecimal totalCollected = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;
        BigDecimal totalOverdue = BigDecimal.ZERO;

        if (!rows.isEmpty() && rows.get(0) != null) {
            Object[] feeData = rows.get(0);
            if (feeData[0] != null) totalFees = (BigDecimal) feeData[0];
            if (feeData[1] != null) totalCollected = (BigDecimal) feeData[1];
            if (feeData[2] != null) totalOutstanding = (BigDecimal) feeData[2];
            if (feeData[3] != null) totalOverdue = (BigDecimal) feeData[3];
        }

        return FeeKpiDto.builder()
                .totalFees(totalFees)
                .totalCollected(totalCollected)
                .totalOutstanding(totalOutstanding)
                .totalOverdue(totalOverdue)
                .build();
    }

    /**
     * Business Rule for Attendance Percentage:
     * Attendance % = PRESENT / (PRESENT + ABSENT) * 100
     * Leave is excluded from the denominator.
     */
    private Double calculateAttendancePercentage(long present, long absent) {
        long totalConsidered = present + absent;
        if (totalConsidered == 0) {
            return 100.0;
        }
        double raw = ((double) present / totalConsidered) * 100.0;
        return Math.round(raw * 10.0) / 10.0; // 1 decimal place e.g. 82.4%
    }

    private double getAttendanceThreshold() {
        Optional<SystemSetting> setting = systemSettingRepository.findBySettingKey("attendance.minimum_percentage");
        if (setting.isPresent()) {
            try {
                return Double.parseDouble(setting.get().getSettingValue());
            } catch (NumberFormatException ignored) {}
        }
        return 75.0;
    }

    private double getExamPassingThreshold() {
        Optional<SystemSetting> setting = systemSettingRepository.findBySettingKey("exam.minimum_percentage");
        if (setting.isPresent()) {
            try {
                return Double.parseDouble(setting.get().getSettingValue());
            } catch (NumberFormatException ignored) {}
        }
        return 70.0;
    }

    private boolean hasAuthority(CustomUserDetails userDetails, String authority) {
        if (userDetails == null || userDetails.getAuthorities() == null) return false;
        return userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> a.equals(authority));
    }

    private String formatActionReadable(String action, String entityName, String entityId) {
        if (action == null) return "System event recorded";
        String cleanAction = action.replace('_', ' ').toLowerCase();
        String idStr = entityId != null ? " (" + entityId + ")" : "";
        String entityStr = entityName != null ? " on " + entityName : "";
        return Character.toUpperCase(cleanAction.charAt(0)) + cleanAction.substring(1) + entityStr + idStr;
    }
}
