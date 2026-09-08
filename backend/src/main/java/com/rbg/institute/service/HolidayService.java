package com.rbg.institute.service;

import com.rbg.institute.dto.attendance.DayStatusDto;
import com.rbg.institute.dto.holiday.CreateHolidayRequest;
import com.rbg.institute.dto.holiday.HolidayDto;
import com.rbg.institute.enums.ProgramType;

import java.time.LocalDate;
import java.util.List;

public interface HolidayService {
    List<HolidayDto> getHolidaysBetween(LocalDate startDate, LocalDate endDate);
    List<HolidayDto> getAllHolidays();
    DayStatusDto checkDayStatus(LocalDate date, ProgramType programType);
    HolidayDto createHoliday(CreateHolidayRequest request, Long currentUserId);
    void deleteHoliday(Long id, Long currentUserId);
}
