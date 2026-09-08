package com.rbg.institute.dto.holiday;

import com.rbg.institute.enums.CalendarDayType;
import com.rbg.institute.enums.ProgramType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HolidayDto {
    private Long id;
    private LocalDate holidayDate;
    private String holidayName;
    private CalendarDayType dayType;
    private ProgramType programType;
    private String remarks;
}
