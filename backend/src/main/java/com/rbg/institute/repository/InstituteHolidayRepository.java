package com.rbg.institute.repository;

import com.rbg.institute.entity.InstituteHoliday;
import com.rbg.institute.enums.ProgramType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface InstituteHolidayRepository extends JpaRepository<InstituteHoliday, Long> {

    List<InstituteHoliday> findByHolidayDateBetweenOrderByHolidayDateAsc(LocalDate startDate, LocalDate endDate);

    List<InstituteHoliday> findByHolidayDate(LocalDate holidayDate);

    @Query("SELECT h FROM InstituteHoliday h WHERE h.holidayDate = :date AND (h.programType IS NULL OR h.programType = :programType)")
    List<InstituteHoliday> findApplicableHolidays(
            @Param("date") LocalDate date,
            @Param("programType") ProgramType programType
    );

    @Query("SELECT h FROM InstituteHoliday h WHERE h.holidayDate BETWEEN :startDate AND :endDate AND (h.programType IS NULL OR h.programType = :programType) ORDER BY h.holidayDate ASC")
    List<InstituteHoliday> findApplicableHolidaysBetween(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("programType") ProgramType programType
    );

    boolean existsByHolidayDateAndHolidayName(LocalDate holidayDate, String holidayName);
}
