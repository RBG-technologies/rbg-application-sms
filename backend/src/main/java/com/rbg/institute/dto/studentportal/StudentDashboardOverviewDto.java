package com.rbg.institute.dto.studentportal;

import com.rbg.institute.dto.material.CourseMaterialDto;
import com.rbg.institute.dto.notification.AnnouncementDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentDashboardOverviewDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String email;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private String batchTiming;
    private String trainerName;
    private Boolean previewMode;
    private List<PreviewStudentOption> previewStudents;

    // My Learning Overview metrics
    private Double attendancePercentage;
    private Long presentDays;
    private Long totalAttendanceDays;
    private Double courseProgressPercentage;
    private Integer completedTopicsCount;
    private Integer pendingTopicsCount;
    private Integer totalAssignedMaterials;
    private Integer upcomingExamsCount;
    private Integer pendingAssignmentsCount;
    private Double overallExamAveragePercent;

    // Learning Progress Breakdown
    private List<String> completedTopics;
    private List<String> pendingTopics;

    // Dashboard Widgets
    private List<CourseMaterialDto> recentMaterials;
    private List<CourseMaterialDto> recentlyViewedMaterials;
    private List<ClassSessionDto> upcomingClasses;
    private List<UpcomingExamSummary> upcomingExams;
    private List<AnnouncementDto> recentAnnouncements;
    private List<ExamPerformancePoint> examPerformanceTrends;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpcomingExamSummary {
        private Long examId;
        private String examName;
        private String examType;
        private Integer durationMinutes;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private String attemptStatus;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExamPerformancePoint {
        private Long attemptId;
        private Long examId;
        private String examName;
        private String examType;
        private Double marksObtained;
        private Double totalMarks;
        private Double percentage;
        private String result;
        private LocalDateTime submittedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PreviewStudentOption {
        private Long studentId;
        private String studentCode;
        private String fullName;
        private String courseName;
        private Integer batchNumber;
        private String batchName;
    }
}

