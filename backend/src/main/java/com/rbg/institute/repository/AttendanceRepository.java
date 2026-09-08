package com.rbg.institute.repository;

import com.rbg.institute.entity.Attendance;
import com.rbg.institute.enums.ProgramType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    Optional<Attendance> findByStudentIdAndAttendanceDate(Long studentId, LocalDate attendanceDate);

    Optional<Attendance> findByStudentIdAndAttendanceDateAndProgramType(Long studentId, LocalDate attendanceDate, ProgramType programType);

    boolean existsByStudentIdAndAttendanceDate(Long studentId, LocalDate attendanceDate);

    boolean existsByStudentIdAndAttendanceDateAndProgramType(Long studentId, LocalDate attendanceDate, ProgramType programType);

    List<Attendance> findByStudentId(Long studentId);

    List<Attendance> findByStudentIdOrderByAttendanceDateDesc(Long studentId);

    List<Attendance> findByStudentIdAndProgramTypeOrderByAttendanceDateDesc(Long studentId, ProgramType programType);

    List<Attendance> findByStudentIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(Long studentId, LocalDate startDate, LocalDate endDate);

    List<Attendance> findByStudentIdAndProgramTypeAndAttendanceDateBetweenOrderByAttendanceDateAsc(
            Long studentId,
            ProgramType programType,
            LocalDate startDate,
            LocalDate endDate
    );

    @Query("SELECT a FROM Attendance a " +
            "JOIN FETCH a.student s " +
            "JOIN FETCH s.batch b " +
            "JOIN FETCH b.course c " +
            "WHERE s.batch.id = :batchId " +
            "AND a.attendanceDate = :attendanceDate " +
            "AND a.programType = :programType")
    List<Attendance> findByBatchIdAndAttendanceDateAndProgramType(
            @Param("batchId") Long batchId,
            @Param("attendanceDate") LocalDate attendanceDate,
            @Param("programType") ProgramType programType
    );

    @Query("SELECT a FROM Attendance a " +
            "JOIN FETCH a.student s " +
            "JOIN FETCH s.batch b " +
            "JOIN FETCH b.course c " +
            "WHERE a.attendanceDate = :attendanceDate " +
            "AND a.programType = :programType")
    List<Attendance> findByAttendanceDateAndProgramType(
            @Param("attendanceDate") LocalDate attendanceDate,
            @Param("programType") ProgramType programType
    );

    @Query("SELECT a FROM Attendance a " +
            "JOIN a.student s " +
            "WHERE s.batch.id = :batchId " +
            "AND a.programType = :programType " +
            "AND a.attendanceDate BETWEEN :startDate AND :endDate")
    List<Attendance> findByBatchIdAndProgramTypeAndDateBetween(
            @Param("batchId") Long batchId,
            @Param("programType") ProgramType programType,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
