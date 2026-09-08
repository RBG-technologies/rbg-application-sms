package com.rbg.institute.dto.attendance;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyAttendanceMatrixDto {
    private int year;
    private int month;
    private int daysInMonth;
    private List<DayStatusDto> days;
    private List<StudentMonthlyRowDto> students;
    private AttendanceSummaryDto overallSummary;
}
