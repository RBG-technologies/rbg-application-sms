package com.rbg.institute.service;

import com.rbg.institute.dto.attendance.AttendanceRecordDto;
import com.rbg.institute.dto.attendance.AttendanceSummaryDto;
import com.rbg.institute.dto.attendance.BulkAttendanceRequest;
import com.rbg.institute.dto.attendance.MonthlyAttendanceMatrixDto;
import com.rbg.institute.enums.ProgramType;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceService {

    List<AttendanceRecordDto> getBatchAttendanceForDate(Long batchId, LocalDate date, ProgramType programType);

    List<AttendanceRecordDto> getJobGuaranteeAttendanceForDate(LocalDate date, Long courseId, Long batchId, String search);

    List<AttendanceRecordDto> saveBulkAttendance(BulkAttendanceRequest request, Long currentUserId);

    AttendanceSummaryDto getStudentAttendanceSummary(Long studentId, ProgramType programType, LocalDate startDate, LocalDate endDate);

    List<AttendanceRecordDto> getStudentAttendanceHistory(Long studentId, ProgramType programType, LocalDate startDate, LocalDate endDate);

    AttendanceSummaryDto getBatchAttendanceSummary(Long batchId, ProgramType programType, LocalDate startDate, LocalDate endDate);

    AttendanceSummaryDto getJobGuaranteeAttendanceSummary(LocalDate startDate, LocalDate endDate);

    MonthlyAttendanceMatrixDto getMonthlyAttendanceMatrix(int year, int month, ProgramType programType, Long batchId, Long courseId);
}
