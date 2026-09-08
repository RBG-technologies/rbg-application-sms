package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.attendance.AttendanceRecordDto;
import com.rbg.institute.dto.attendance.AttendanceSummaryDto;
import com.rbg.institute.dto.attendance.BulkAttendanceRequest;
import com.rbg.institute.dto.attendance.DayStatusDto;
import com.rbg.institute.dto.attendance.MonthlyAttendanceMatrixDto;
import com.rbg.institute.enums.ProgramType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.AttendanceService;
import com.rbg.institute.service.HolidayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;
    private final HolidayService holidayService;

    @GetMapping("/batch/{batchId}")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<List<AttendanceRecordDto>>> getBatchAttendance(
            @PathVariable Long batchId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false, defaultValue = "MAIN_COURSE") ProgramType programType
    ) {
        List<AttendanceRecordDto> records = attendanceService.getBatchAttendanceForDate(batchId, date, programType);
        return ResponseEntity.ok(ApiResponse.success(records));
    }

    @GetMapping("/job-guarantee")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<List<AttendanceRecordDto>>> getJobGuaranteeAttendance(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String search
    ) {
        List<AttendanceRecordDto> records = attendanceService.getJobGuaranteeAttendanceForDate(date, courseId, batchId, search);
        return ResponseEntity.ok(ApiResponse.success(records));
    }

    @PostMapping("/bulk")
    @PreAuthorize("hasAuthority('ATTENDANCE_CREATE')")
    public ResponseEntity<ApiResponse<List<AttendanceRecordDto>>> saveBulkAttendance(
            @Valid @RequestBody BulkAttendanceRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<AttendanceRecordDto> saved = attendanceService.saveBulkAttendance(request, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Attendance saved successfully", saved));
    }

    @GetMapping("/student/{studentId}/summary")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<AttendanceSummaryDto>> getStudentAttendanceSummary(
            @PathVariable Long studentId,
            @RequestParam(required = false) ProgramType programType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        AttendanceSummaryDto summary = attendanceService.getStudentAttendanceSummary(studentId, programType, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    @GetMapping("/student/{studentId}/history")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<List<AttendanceRecordDto>>> getStudentAttendanceHistory(
            @PathVariable Long studentId,
            @RequestParam(required = false) ProgramType programType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<AttendanceRecordDto> history = attendanceService.getStudentAttendanceHistory(studentId, programType, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success(history));
    }

    @GetMapping("/batch/{batchId}/summary")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<AttendanceSummaryDto>> getBatchAttendanceSummary(
            @PathVariable Long batchId,
            @RequestParam(required = false, defaultValue = "MAIN_COURSE") ProgramType programType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        AttendanceSummaryDto summary = attendanceService.getBatchAttendanceSummary(batchId, programType, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    @GetMapping("/day-status")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<DayStatusDto>> getDayStatus(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false, defaultValue = "MAIN_COURSE") ProgramType programType
    ) {
        DayStatusDto status = holidayService.checkDayStatus(date, programType);
        return ResponseEntity.ok(ApiResponse.success(status));
    }

    @GetMapping("/monthly-matrix")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<MonthlyAttendanceMatrixDto>> getMonthlyMatrix(
            @RequestParam int year,
            @RequestParam int month,
            @RequestParam(required = false, defaultValue = "MAIN_COURSE") ProgramType programType,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) Long courseId
    ) {
        MonthlyAttendanceMatrixDto matrix = attendanceService.getMonthlyAttendanceMatrix(year, month, programType, batchId, courseId);
        return ResponseEntity.ok(ApiResponse.success(matrix));
    }
}
