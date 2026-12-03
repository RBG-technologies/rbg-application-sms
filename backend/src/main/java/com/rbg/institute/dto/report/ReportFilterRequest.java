package com.rbg.institute.dto.report;

import com.rbg.institute.enums.AttendanceStatus;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.PaymentMethod;
import com.rbg.institute.enums.ProgramType;
import com.rbg.institute.enums.StudentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportFilterRequest {

    // Common Academic Filters
    private Long courseId;
    private Long batchId;
    private Long studentId;
    private String search; // Searches studentCode, name, phone, email

    // Student Status
    private StudentStatus studentStatus;
    private Boolean jobGuarantee;

    // Attendance Filters
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate attendanceDate;
    private String monthYear; // Format: YYYY-MM (e.g. "2026-09")
    private ProgramType programType; // MAIN_COURSE, JOB_GUARANTEE
    private AttendanceStatus attendanceStatus;
    @Builder.Default
    private Double attendanceThreshold = 75.0; // Default 75% for low attendance

    // Exam Filters
    private Long examId;
    private String examResult; // "PASSED", "FAILED"
    @Builder.Default
    private Double examThreshold = 70.0; // Default 70% passing threshold

    // Financial Filters
    private FeeStatus feeStatus;
    private PaymentMethod paymentMethod;

    // Date Range (General & Financial)
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate fromDate;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate toDate;

    // Pagination & Sorting
    @Builder.Default
    private Integer page = 0;
    @Builder.Default
    private Integer size = 25;
    private String sortBy;
    @Builder.Default
    private String sortDirection = "ASC";
}
