package com.rbg.institute.dto.holiday;

import com.rbg.institute.enums.CalendarDayType;
import com.rbg.institute.enums.ProgramType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateHolidayRequest {

    @NotNull(message = "Holiday date is required")
    private LocalDate holidayDate;

    @NotBlank(message = "Holiday name is required")
    private String holidayName;

    @Builder.Default
    private CalendarDayType dayType = CalendarDayType.HOLIDAY;

    private ProgramType programType; // null means applies to all programs

    private String remarks;
}
