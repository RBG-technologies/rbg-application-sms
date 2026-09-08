package com.rbg.institute.entity;

import com.rbg.institute.enums.CalendarDayType;
import com.rbg.institute.enums.ProgramType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(
    name = "institute_holidays",
    indexes = {
        @Index(name = "idx_holiday_date", columnList = "holiday_date"),
        @Index(name = "idx_holiday_program", columnList = "program_type")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class InstituteHoliday extends BaseEntity {

    @Column(name = "holiday_date", nullable = false)
    private LocalDate holidayDate;

    @Column(name = "holiday_name", nullable = false, length = 100)
    private String holidayName;

    @Enumerated(EnumType.STRING)
    @Column(name = "day_type", nullable = false, length = 30)
    private CalendarDayType dayType = CalendarDayType.HOLIDAY;

    @Enumerated(EnumType.STRING)
    @Column(name = "program_type", length = 30)
    private ProgramType programType;

    @Column(name = "remarks", length = 255)
    private String remarks;
}
