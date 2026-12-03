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

    @Query("SELECT a.status, COUNT(a) FROM Attendance a " +
            "JOIN a.student s JOIN s.batch b JOIN b.course c " +
            "WHERE (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:programType IS NULL OR a.programType = :programType) " +
            "AND (:startDate IS NULL OR a.attendanceDate >= :startDate) " +
            "AND (:endDate IS NULL OR a.attendanceDate <= :endDate) " +
            "GROUP BY a.status")
    List<Object[]> aggregateAttendanceStatusCounts(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("programType") ProgramType programType,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("SELECT YEAR(a.attendanceDate), MONTH(a.attendanceDate), a.status, COUNT(a) " +
            "FROM Attendance a JOIN a.student s JOIN s.batch b JOIN b.course c " +
            "WHERE (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:startDate IS NULL OR a.attendanceDate >= :startDate) " +
            "AND (:endDate IS NULL OR a.attendanceDate <= :endDate) " +
            "GROUP BY YEAR(a.attendanceDate), MONTH(a.attendanceDate), a.status " +
            "ORDER BY YEAR(a.attendanceDate) ASC, MONTH(a.attendanceDate) ASC")
    List<Object[]> aggregateMonthlyAttendance(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("SELECT s.id, s.studentCode, s.fullName, c.courseName, b.batchNumber, " +
            "SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END), " +
            "SUM(CASE WHEN a.status = 'ABSENT' THEN 1 ELSE 0 END), " +
            "SUM(CASE WHEN a.status = 'LEAVE' THEN 1 ELSE 0 END) " +
            "FROM Attendance a JOIN a.student s JOIN s.batch b JOIN b.course c " +
            "WHERE (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:startDate IS NULL OR a.attendanceDate >= :startDate) " +
            "AND (:endDate IS NULL OR a.attendanceDate <= :endDate) " +
            "GROUP BY s.id, s.studentCode, s.fullName, c.courseName, b.batchNumber")
    List<Object[]> aggregateStudentAttendanceSummary(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("SELECT a FROM Attendance a " +
            "JOIN FETCH a.student s " +
            "LEFT JOIN FETCH s.batch b " +
            "LEFT JOIN FETCH b.course c " +
            "WHERE (:attendanceDate IS NULL OR a.attendanceDate = :attendanceDate) " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:programType IS NULL OR a.programType = :programType) " +
            "AND (:status IS NULL OR a.status = :status) " +
            "AND (:startDate IS NULL OR a.attendanceDate >= :startDate) " +
            "AND (:endDate IS NULL OR a.attendanceDate <= :endDate) " +
            "AND (:search IS NULL OR :search = '' OR " +
            "     LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "     LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "     s.phone LIKE CONCAT('%', :search, '%')) " +
            "ORDER BY a.attendanceDate DESC, s.studentCode ASC")
    List<Attendance> searchAttendanceRecords(
            @Param("attendanceDate") LocalDate attendanceDate,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("programType") ProgramType programType,
            @Param("status") com.rbg.institute.enums.AttendanceStatus status,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("search") String search
    );

    @Query("SELECT a.student.id, a.status, COUNT(a) FROM Attendance a WHERE a.student.id IN :studentIds GROUP BY a.student.id, a.status")
    List<Object[]> countAttendanceByStudentIdsGroupedByStatus(@Param("studentIds") List<Long> studentIds);
}
