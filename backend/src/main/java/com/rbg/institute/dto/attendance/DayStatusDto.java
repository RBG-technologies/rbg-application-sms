package com.rbg.institute.dto.attendance;

import com.rbg.institute.enums.CalendarDayType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DayStatusDto {
    private LocalDate date;
    private int dayOfMonth;
    private String dayOfWeek;
    private CalendarDayType dayType;
    @com.fasterxml.jackson.annotation.JsonProperty("isSunday")
    private boolean isSunday;
    private String holidayName;
    @com.fasterxml.jackson.annotation.JsonProperty("canMarkAttendance")
    private boolean canMarkAttendance;
}
