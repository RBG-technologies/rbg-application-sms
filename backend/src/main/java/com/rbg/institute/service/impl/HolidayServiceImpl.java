package com.rbg.institute.service.impl;

import com.rbg.institute.dto.attendance.DayStatusDto;
import com.rbg.institute.dto.holiday.CreateHolidayRequest;
import com.rbg.institute.dto.holiday.HolidayDto;
import com.rbg.institute.entity.InstituteHoliday;
import com.rbg.institute.enums.CalendarDayType;
import com.rbg.institute.enums.ProgramType;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.InstituteHolidayRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.HolidayService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class HolidayServiceImpl implements HolidayService {

    private final InstituteHolidayRepository holidayRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<HolidayDto> getHolidaysBetween(LocalDate startDate, LocalDate endDate) {
        return holidayRepository.findByHolidayDateBetweenOrderByHolidayDateAsc(startDate, endDate)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<HolidayDto> getAllHolidays() {
        return holidayRepository.findAll()
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public DayStatusDto checkDayStatus(LocalDate date, ProgramType programType) {
        boolean isSunday = (date.getDayOfWeek() == DayOfWeek.SUNDAY);
        List<InstituteHoliday> applicable = holidayRepository.findApplicableHolidays(date, programType);

        if (!applicable.isEmpty()) {
            InstituteHoliday holiday = applicable.get(0);
            if (holiday.getDayType() == CalendarDayType.SUNDAY_OVERRIDE) {
                // Class explicitly conducted on a Sunday
                return DayStatusDto.builder()
                        .date(date)
                        .dayOfMonth(date.getDayOfMonth())
                        .dayOfWeek(date.getDayOfWeek().name())
                        .dayType(CalendarDayType.CLASS)
                        .isSunday(isSunday)
                        .holidayName(holiday.getHolidayName())
                        .canMarkAttendance(true)
                        .build();
            }

            return DayStatusDto.builder()
                    .date(date)
                    .dayOfMonth(date.getDayOfMonth())
                    .dayOfWeek(date.getDayOfWeek().name())
                    .dayType(holiday.getDayType())
                    .isSunday(isSunday)
                    .holidayName(holiday.getHolidayName())
                    .canMarkAttendance(false)
                    .build();
        }

        if (isSunday) {
            return DayStatusDto.builder()
                    .date(date)
                    .dayOfMonth(date.getDayOfMonth())
                    .dayOfWeek(date.getDayOfWeek().name())
                    .dayType(CalendarDayType.SUNDAY)
                    .isSunday(true)
                    .holidayName("Sunday")
                    .canMarkAttendance(false)
                    .build();
        }

        return DayStatusDto.builder()
                .date(date)
                .dayOfMonth(date.getDayOfMonth())
                .dayOfWeek(date.getDayOfWeek().name())
                .dayType(CalendarDayType.CLASS)
                .isSunday(false)
                .holidayName(null)
                .canMarkAttendance(true)
                .build();
    }

    @Override
    @Transactional
    public HolidayDto createHoliday(CreateHolidayRequest request, Long currentUserId) {
        InstituteHoliday holiday = new InstituteHoliday();
        holiday.setHolidayDate(request.getHolidayDate());
        holiday.setHolidayName(request.getHolidayName());
        holiday.setDayType(request.getDayType() != null ? request.getDayType() : CalendarDayType.HOLIDAY);
        holiday.setProgramType(request.getProgramType());
        holiday.setRemarks(request.getRemarks());

        InstituteHoliday saved = holidayRepository.save(holiday);

        auditService.logEvent(
                currentUserId,
                "HOLIDAY_CREATED",
                "INSTITUTE_HOLIDAY",
                saved.getId().toString(),
                null,
                String.format("Created holiday '%s' on %s (%s)", saved.getHolidayName(), saved.getHolidayDate(), saved.getDayType()),
                null
        );

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public void deleteHoliday(Long id, Long currentUserId) {
        InstituteHoliday holiday = holidayRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Holiday not found with id: " + id));

        holidayRepository.delete(holiday);

        auditService.logEvent(
                currentUserId,
                "HOLIDAY_DELETED",
                "INSTITUTE_HOLIDAY",
                id.toString(),
                String.format("Deleted holiday '%s' on %s", holiday.getHolidayName(), holiday.getHolidayDate()),
                null,
                null
        );
    }

    private HolidayDto mapToDto(InstituteHoliday holiday) {
        return HolidayDto.builder()
                .id(holiday.getId())
                .holidayDate(holiday.getHolidayDate())
                .holidayName(holiday.getHolidayName())
                .dayType(holiday.getDayType())
                .programType(holiday.getProgramType())
                .remarks(holiday.getRemarks())
                .build();
    }
}
