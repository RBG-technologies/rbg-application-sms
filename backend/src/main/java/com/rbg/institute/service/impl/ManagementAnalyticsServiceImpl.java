package com.rbg.institute.service.impl;

import com.rbg.institute.dto.analytics.ManagementAnalyticsDto;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.ManagementAnalyticsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ManagementAnalyticsServiceImpl implements ManagementAnalyticsService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final AttendanceRepository attendanceRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final StudentFeeRepository studentFeeRepository;

    @Override
    @Transactional(readOnly = true)
    public ManagementAnalyticsDto getManagementAnalytics() {
        // 1. Student Status Distribution
        List<Object[]> statusCounts = studentRepository.countStudentsGroupedByStatus(null, null, null, null);
        long active = 0;
        long completed = 0;
        long dropped = 0;
        long placed = 0;
        long inactive = 0;

        for (Object[] row : statusCounts) {
            if (row[0] != null) {
                StudentStatus st = (StudentStatus) row[0];
                long cnt = ((Number) row[1]).longValue();
                switch (st) {
                    case ACTIVE: active += cnt; break;
                    case COMPLETED: completed += cnt; break;
                    case DROPPED: dropped += cnt; break;
                    case PLACED: placed += cnt; break;
                    case INACTIVE: inactive += cnt; break;
                }
            }
        }
        long totalStudents = active + completed + dropped + placed + inactive;

        // Completion Rate = Completed / (Completed + Active + Dropped) * 100
        double relevantCompletionDenom = completed + active + dropped;
        double completionRate = relevantCompletionDenom > 0 ? ((double) completed / relevantCompletionDenom) * 100.0 : 0.0;

        // Placement Rate = Placed / (Placed + Completed) * 100
        double relevantPlacementDenom = placed + completed;
        double placementRate = relevantPlacementDenom > 0 ? ((double) placed / relevantPlacementDenom) * 100.0 : 0.0;

        // Dropout Rate = Dropped / Total * 100
        double dropoutRate = totalStudents > 0 ? ((double) dropped / totalStudents) * 100.0 : 0.0;

        // 2. Average Attendance Rate
        double avgAttendance = 0.0;
        List<Object[]> attStats = attendanceRepository.aggregateAttendanceStatusCounts(null, null, null, null, null);
        long present = 0;
        long absent = 0;
        for (Object[] row : attStats) {
            if (row[0] != null) {
                String s = row[0].toString();
                long count = ((Number) row[1]).longValue();
                if ("PRESENT".equalsIgnoreCase(s)) present += count;
                else if ("ABSENT".equalsIgnoreCase(s)) absent += count;
            }
        }
        if (present + absent > 0) {
            avgAttendance = ((double) present / (present + absent)) * 100.0;
        }

        // 3. Average Exam Score
        double avgExamScore = 0.0;
        List<Object[]> examStats = examAttemptRepository.aggregateExamAttemptStats(null, null);
        if (!examStats.isEmpty() && examStats.get(0)[0] != null) {
            avgExamScore = ((Number) examStats.get(0)[0]).doubleValue();
        }

        // 4. Financial KPIs
        BigDecimal receivable = BigDecimal.ZERO;
        BigDecimal collected = BigDecimal.ZERO;
        BigDecimal outstanding = BigDecimal.ZERO;
        List<Object[]> feeKpi = studentFeeRepository.aggregateFeeKpi(null, null);
        if (!feeKpi.isEmpty() && feeKpi.get(0) != null) {
            Object[] row = feeKpi.get(0);
            if (row[0] != null) receivable = new BigDecimal(row[0].toString());
            if (row[1] != null) collected = new BigDecimal(row[1].toString());
            if (row[2] != null) outstanding = new BigDecimal(row[2].toString());
        }

        // 5. Course Summaries
        List<Course> courses = courseRepository.findByActiveTrueOrderByCourseNameAsc();
        List<ManagementAnalyticsDto.CoursePerformanceSummaryDto> courseSummaries = new ArrayList<>();
        for (Course c : courses) {
            List<Object[]> cAttStats = attendanceRepository.aggregateAttendanceStatusCounts(c.getId(), null, null, null, null);
            long cPres = 0;
            long cAbs = 0;
            for (Object[] r : cAttStats) {
                if (r[0] != null) {
                    if ("PRESENT".equalsIgnoreCase(r[0].toString())) cPres += ((Number) r[1]).longValue();
                    else if ("ABSENT".equalsIgnoreCase(r[0].toString())) cAbs += ((Number) r[1]).longValue();
                }
            }
            double cAttPct = (cPres + cAbs > 0) ? ((double) cPres / (cPres + cAbs)) * 100.0 : 0.0;

            double cExamAvg = 0.0;
            List<Object[]> cExamStats = examAttemptRepository.aggregateExamAttemptStats(c.getId(), null);
            if (!cExamStats.isEmpty() && cExamStats.get(0)[0] != null) {
                cExamAvg = ((Number) cExamStats.get(0)[0]).doubleValue();
            }

            BigDecimal cCollected = BigDecimal.ZERO;
            List<Object[]> cFeeKpi = studentFeeRepository.aggregateFeeKpi(c.getId(), null);
            if (!cFeeKpi.isEmpty() && cFeeKpi.get(0) != null && cFeeKpi.get(0)[1] != null) {
                cCollected = new BigDecimal(cFeeKpi.get(0)[1].toString());
            }

            // Student count for course
            List<Object[]> courseStudents = studentRepository.countStudentsGroupedByStatus(c.getId(), null, null, null);
            long cTotal = 0;
            long cActive = 0;
            for (Object[] r : courseStudents) {
                if (r[0] != null) {
                    long cnt = ((Number) r[1]).longValue();
                    cTotal += cnt;
                    if (StudentStatus.ACTIVE.equals(r[0])) cActive += cnt;
                }
            }

            courseSummaries.add(ManagementAnalyticsDto.CoursePerformanceSummaryDto.builder()
                    .courseId(c.getId())
                    .courseName(c.getCourseName())
                    .totalStudents(cTotal)
                    .activeStudents(cActive)
                    .averageAttendance(Math.round(cAttPct * 10.0) / 10.0)
                    .averageExamScore(Math.round(cExamAvg * 10.0) / 10.0)
                    .totalFeesCollected(cCollected)
                    .build());
        }

        // 6. Batch Occupancies
        List<Batch> batches = batchRepository.findAll();
        List<ManagementAnalyticsDto.BatchOccupancySummaryDto> batchOccupancies = new ArrayList<>();
        for (Batch b : batches) {
            long enrolled = studentRepository.countByBatchId(b.getId());
            int cap = b.getMaxCapacity() != null ? b.getMaxCapacity() : 30;
            int avail = Math.max(0, cap - (int) enrolled);
            double occ = cap > 0 ? ((double) enrolled / cap) * 100.0 : 0.0;

            String trainer = b.getTrainer() != null ? b.getTrainer().getFullName() : (b.getTrainerName() != null ? b.getTrainerName() : "Unassigned");

            batchOccupancies.add(ManagementAnalyticsDto.BatchOccupancySummaryDto.builder()
                    .batchId(b.getId())
                    .batchNumber(b.getBatchNumber())
                    .batchName(b.getBatchName())
                    .courseName(b.getCourse().getCourseName())
                    .maxCapacity(cap)
                    .enrolledStudents((int) enrolled)
                    .availableSeats(avail)
                    .occupancyPercentage(Math.round(occ * 10.0) / 10.0)
                    .trainerName(trainer)
                    .status(b.getStatus().name())
                    .build());
        }

        return ManagementAnalyticsDto.builder()
                .totalStudents(totalStudents)
                .activeStudents(active)
                .completedStudents(completed)
                .droppedStudents(dropped)
                .placedStudents(placed)
                .completionRate(Math.round(completionRate * 10.0) / 10.0)
                .placementRate(Math.round(placementRate * 10.0) / 10.0)
                .dropoutRate(Math.round(dropoutRate * 10.0) / 10.0)
                .averageAttendanceRate(Math.round(avgAttendance * 10.0) / 10.0)
                .averageExamScore(Math.round(avgExamScore * 10.0) / 10.0)
                .totalRevenueReceivable(receivable)
                .totalRevenueCollected(collected)
                .totalRevenueOutstanding(outstanding)
                .courseSummaries(courseSummaries)
                .batchOccupancies(batchOccupancies)
                .build();
    }
}
