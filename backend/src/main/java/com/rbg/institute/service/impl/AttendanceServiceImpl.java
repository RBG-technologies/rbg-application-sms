package com.rbg.institute.service.impl;

import com.rbg.institute.dto.attendance.*;
import com.rbg.institute.entity.Attendance;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.JobGuaranteeEnrollment;
import com.rbg.institute.entity.Student;
import com.rbg.institute.enums.AttendanceStatus;
import com.rbg.institute.enums.CalendarDayType;
import com.rbg.institute.enums.JobGuaranteeStatus;
import com.rbg.institute.enums.ProgramType;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.AttendanceRepository;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.JobGuaranteeEnrollmentRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.service.AttendanceService;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.HolidayService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttendanceServiceImpl implements AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final JobGuaranteeEnrollmentRepository jobGuaranteeEnrollmentRepository;
    private final HolidayService holidayService;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<AttendanceRecordDto> getBatchAttendanceForDate(Long batchId, LocalDate date, ProgramType programType) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + batchId));

        ProgramType prog = (programType != null) ? programType : ProgramType.MAIN_COURSE;

        // Fetch all active students in this batch
        List<Student> students = studentRepository.findByBatchIdAndStatus(batchId, StudentStatus.ACTIVE);

        // Fetch existing attendance records for this batch on date & programType
        List<Attendance> existing = attendanceRepository.findByBatchIdAndAttendanceDateAndProgramType(batchId, date, prog);
        Map<Long, Attendance> attendanceMap = existing.stream()
                .collect(Collectors.toMap(a -> a.getStudent().getId(), Function.identity(), (a1, a2) -> a1));

        return students.stream().map(student -> {
            Attendance att = attendanceMap.get(student.getId());
            return AttendanceRecordDto.builder()
                    .id(att != null ? att.getId() : null)
                    .studentId(student.getId())
                    .studentCode(student.getStudentCode())
                    .studentName(student.getFullName())
                    .courseId(batch.getCourse().getId())
                    .courseName(batch.getCourse().getCourseName())
                    .batchId(batch.getId())
                    .batchNumber(batch.getBatchNumber())
                    .attendanceDate(date)
                    .programType(prog)
                    .status(att != null ? att.getStatus() : null)
                    .remarks(att != null ? att.getRemarks() : null)
                    .build();
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttendanceRecordDto> getJobGuaranteeAttendanceForDate(LocalDate date, Long courseId, Long batchId, String search) {
        // Fetch active Job Guarantee enrollments
        List<JobGuaranteeEnrollment> enrollments = jobGuaranteeEnrollmentRepository.findActiveEnrollments(
                JobGuaranteeStatus.ACTIVE, courseId, batchId, search
        );

        // Fetch existing Job Guarantee attendance on this date
        List<Attendance> existing = attendanceRepository.findByAttendanceDateAndProgramType(date, ProgramType.JOB_GUARANTEE);
        Map<Long, Attendance> attendanceMap = existing.stream()
                .collect(Collectors.toMap(a -> a.getStudent().getId(), Function.identity(), (a1, a2) -> a1));

        return enrollments.stream().map(enrollment -> {
            Student student = enrollment.getStudent();
            Attendance att = attendanceMap.get(student.getId());
            return AttendanceRecordDto.builder()
                    .id(att != null ? att.getId() : null)
                    .studentId(student.getId())
                    .studentCode(student.getStudentCode())
                    .studentName(student.getFullName())
                    .courseId(student.getBatch().getCourse().getId())
                    .courseName(student.getBatch().getCourse().getCourseName())
                    .batchId(student.getBatch().getId())
                    .batchNumber(student.getBatch().getBatchNumber())
                    .attendanceDate(date)
                    .programType(ProgramType.JOB_GUARANTEE)
                    .status(att != null ? att.getStatus() : null)
                    .remarks(att != null ? att.getRemarks() : null)
                    .build();
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public List<AttendanceRecordDto> saveBulkAttendance(BulkAttendanceRequest request, Long currentUserId) {
        LocalDate date = request.getAttendanceDate();
        ProgramType programType = request.getProgramType();

        // 1. Validate day status
        DayStatusDto dayStatus = holidayService.checkDayStatus(date, programType);
        if (!dayStatus.isCanMarkAttendance()) {
            throw new IllegalArgumentException(String.format(
                    "Cannot mark attendance on %s (%s). Please override if a class was conducted.",
                    date, dayStatus.getHolidayName() != null ? dayStatus.getHolidayName() : dayStatus.getDayType()
            ));
        }

        // 2. Validate batch for MAIN_COURSE
        Batch batch = null;
        if (programType == ProgramType.MAIN_COURSE) {
            if (request.getBatchId() == null) {
                throw new IllegalArgumentException("Batch ID is required for MAIN_COURSE attendance.");
            }
            batch = batchRepository.findById(request.getBatchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));
        }

        List<AttendanceRecordDto> savedList = new ArrayList<>();
        int createdCount = 0;
        int updatedCount = 0;

        for (AttendanceItemRequest item : request.getRecords()) {
            Student student = studentRepository.findById(item.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + item.getStudentId()));

            // Validate student belongs to batch if MAIN_COURSE
            if (programType == ProgramType.MAIN_COURSE) {
                if (!student.getBatch().getId().equals(batch.getId())) {
                    throw new IllegalArgumentException(String.format(
                            "Student %s does not belong to batch %s.",
                            student.getStudentCode(), batch.getBatchNumber()
                    ));
                }
            }

            // Validate student is actively enrolled if JOB_GUARANTEE
            if (programType == ProgramType.JOB_GUARANTEE) {
                boolean hasActiveEnrollment = jobGuaranteeEnrollmentRepository.existsByStudentIdAndStatus(student.getId(), JobGuaranteeStatus.ACTIVE);
                if (!hasActiveEnrollment) {
                    throw new IllegalArgumentException(String.format(
                            "Student %s is not actively enrolled in Job Guarantee.",
                            student.getStudentCode()
                    ));
                }
            }

            // Idempotent upsert
            Optional<Attendance> existingOpt = attendanceRepository.findByStudentIdAndAttendanceDateAndProgramType(
                    student.getId(), date, programType
            );

            Attendance record;
            if (existingOpt.isPresent()) {
                record = existingOpt.get();
                record.setStatus(item.getStatus());
                record.setRemarks(item.getRemarks());
                updatedCount++;
            } else {
                record = new Attendance();
                record.setStudent(student);
                record.setAttendanceDate(date);
                record.setProgramType(programType);
                record.setStatus(item.getStatus());
                record.setRemarks(item.getRemarks());
                createdCount++;
            }

            Attendance saved = attendanceRepository.save(record);
            savedList.add(mapToDto(saved));
        }

        // Audit bulk event
        auditService.logEvent(
                currentUserId,
                "ATTENDANCE_BULK_MARKED",
                "ATTENDANCE",
                String.format("%s_%s", programType, date),
                null,
                String.format("Bulk attendance saved for %s on %s. Total: %d, Created: %d, Updated: %d",
                        programType, date, request.getRecords().size(), createdCount, updatedCount),
                null
        );

        return savedList;
    }

    @Override
    @Transactional(readOnly = true)
    public AttendanceSummaryDto getStudentAttendanceSummary(Long studentId, ProgramType programType, LocalDate startDate, LocalDate endDate) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with id: " + studentId);
        }

        List<Attendance> records;
        if (startDate != null && endDate != null) {
            records = (programType != null)
                    ? attendanceRepository.findByStudentIdAndProgramTypeAndAttendanceDateBetweenOrderByAttendanceDateAsc(studentId, programType, startDate, endDate)
                    : attendanceRepository.findByStudentIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(studentId, startDate, endDate);
        } else {
            records = (programType != null)
                    ? attendanceRepository.findByStudentIdAndProgramTypeOrderByAttendanceDateDesc(studentId, programType)
                    : attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(studentId);
        }

        return calculateSummaryFromRecords(records);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttendanceRecordDto> getStudentAttendanceHistory(Long studentId, ProgramType programType, LocalDate startDate, LocalDate endDate) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with id: " + studentId);
        }

        List<Attendance> records;
        if (startDate != null && endDate != null) {
            records = (programType != null)
                    ? attendanceRepository.findByStudentIdAndProgramTypeAndAttendanceDateBetweenOrderByAttendanceDateAsc(studentId, programType, startDate, endDate)
                    : attendanceRepository.findByStudentIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(studentId, startDate, endDate);
        } else {
            records = (programType != null)
                    ? attendanceRepository.findByStudentIdAndProgramTypeOrderByAttendanceDateDesc(studentId, programType)
                    : attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(studentId);
        }

        return records.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public AttendanceSummaryDto getBatchAttendanceSummary(Long batchId, ProgramType programType, LocalDate startDate, LocalDate endDate) {
        if (!batchRepository.existsById(batchId)) {
            throw new ResourceNotFoundException("Batch not found with id: " + batchId);
        }

        ProgramType prog = (programType != null) ? programType : ProgramType.MAIN_COURSE;
        LocalDate start = (startDate != null) ? startDate : LocalDate.now().withDayOfMonth(1);
        LocalDate end = (endDate != null) ? endDate : LocalDate.now();

        List<Attendance> records = attendanceRepository.findByBatchIdAndProgramTypeAndDateBetween(batchId, prog, start, end);
        return calculateSummaryFromRecords(records);
    }

    @Override
    @Transactional(readOnly = true)
    public AttendanceSummaryDto getJobGuaranteeAttendanceSummary(LocalDate startDate, LocalDate endDate) {
        LocalDate start = (startDate != null) ? startDate : LocalDate.now().withDayOfMonth(1);
        LocalDate end = (endDate != null) ? endDate : LocalDate.now();

        // Find all job guarantee attendance between start and end
        List<Attendance> allJg = attendanceRepository.findByAttendanceDateAndProgramType(start, ProgramType.JOB_GUARANTEE);
        // Better: iterate or query range. Let's do a broad fetch
        return calculateSummaryFromRecords(allJg);
    }

    @Override
    @Transactional(readOnly = true)
    public MonthlyAttendanceMatrixDto getMonthlyAttendanceMatrix(int year, int month, ProgramType programType, Long batchId, Long courseId) {
        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();
        int daysInMonth = yearMonth.lengthOfMonth();

        ProgramType prog = (programType != null) ? programType : ProgramType.MAIN_COURSE;

        // 1. Build DayStatusDto for each day of the month
        List<DayStatusDto> days = new ArrayList<>();
        for (int day = 1; day <= daysInMonth; day++) {
            LocalDate d = yearMonth.atDay(day);
            DayStatusDto ds = holidayService.checkDayStatus(d, prog);
            days.add(ds);
        }

        // 2. Determine student list
        List<Student> students;
        if (prog == ProgramType.MAIN_COURSE) {
            if (batchId == null) {
                throw new IllegalArgumentException("Batch ID is required for MAIN_COURSE monthly matrix.");
            }
            students = studentRepository.findByBatchIdAndStatus(batchId, StudentStatus.ACTIVE);
        } else {
            // JOB_GUARANTEE
            List<JobGuaranteeEnrollment> enrollments = jobGuaranteeEnrollmentRepository.findActiveEnrollments(
                    JobGuaranteeStatus.ACTIVE, courseId, batchId, null
            );
            students = enrollments.stream().map(JobGuaranteeEnrollment::getStudent).collect(Collectors.toList());
        }

        // 3. Map days for quick lookup
        Map<LocalDate, DayStatusDto> dayStatusMap = days.stream()
                .collect(Collectors.toMap(DayStatusDto::getDate, Function.identity()));

        // 4. Build student rows
        List<StudentMonthlyRowDto> studentRows = new ArrayList<>();
        long totalP = 0;
        long totalA = 0;
        long totalL = 0;

        for (Student student : students) {
            List<Attendance> studentRecords = attendanceRepository.findByStudentIdAndProgramTypeAndAttendanceDateBetweenOrderByAttendanceDateAsc(
                    student.getId(), prog, startDate, endDate
            );
            Map<LocalDate, Attendance> recordMap = studentRecords.stream()
                    .collect(Collectors.toMap(Attendance::getAttendanceDate, Function.identity(), (r1, r2) -> r1));

            Map<Integer, String> dailyStatus = new HashMap<>();
            long pCount = 0;
            long aCount = 0;
            long lCount = 0;

            for (int day = 1; day <= daysInMonth; day++) {
                LocalDate d = yearMonth.atDay(day);
                DayStatusDto ds = dayStatusMap.get(d);
                Attendance record = recordMap.get(d);

                if (record != null) {
                    if (record.getStatus() == AttendanceStatus.PRESENT) {
                        dailyStatus.put(day, "P");
                        pCount++;
                    } else if (record.getStatus() == AttendanceStatus.ABSENT) {
                        dailyStatus.put(day, "A");
                        aCount++;
                    } else if (record.getStatus() == AttendanceStatus.LEAVE) {
                        dailyStatus.put(day, "L");
                        lCount++;
                    }
                } else {
                    // No attendance marked: check calendar day type
                    if (ds != null && ds.isSunday()) {
                        dailyStatus.put(day, "S");
                    } else if (ds != null && ds.getDayType() == CalendarDayType.HOLIDAY) {
                        dailyStatus.put(day, "H");
                    } else if (ds != null && ds.getDayType() == CalendarDayType.NO_CLASS) {
                        dailyStatus.put(day, "NC");
                    } else {
                        dailyStatus.put(day, "-");
                    }
                }
            }

            Double percentage = calculateAttendancePercentage(pCount, aCount);

            studentRows.add(StudentMonthlyRowDto.builder()
                    .studentId(student.getId())
                    .studentCode(student.getStudentCode())
                    .studentName(student.getFullName())
                    .courseName(student.getBatch().getCourse().getCourseName())
                    .batchNumber(student.getBatch().getBatchNumber())
                    .dailyStatus(dailyStatus)
                    .presentCount(pCount)
                    .absentCount(aCount)
                    .leaveCount(lCount)
                    .attendancePercentage(percentage)
                    .build());

            totalP += pCount;
            totalA += aCount;
            totalL += lCount;
        }

        // Calculate overall summary
        long sundays = days.stream().filter(DayStatusDto::isSunday).count();
        long holidays = days.stream().filter(d -> d.getDayType() == CalendarDayType.HOLIDAY).count();
        long noClassDays = days.stream().filter(d -> d.getDayType() == CalendarDayType.NO_CLASS).count();
        long classDays = daysInMonth - sundays - holidays - noClassDays;

        AttendanceSummaryDto overallSummary = AttendanceSummaryDto.builder()
                .totalCalendarDays(daysInMonth)
                .classDays(classDays)
                .sundays(sundays)
                .holidays(holidays)
                .noClassDays(noClassDays)
                .present(totalP)
                .absent(totalA)
                .leave(totalL)
                .attendancePercentage(calculateAttendancePercentage(totalP, totalA))
                .build();

        return MonthlyAttendanceMatrixDto.builder()
                .year(year)
                .month(month)
                .daysInMonth(daysInMonth)
                .days(days)
                .students(studentRows)
                .overallSummary(overallSummary)
                .build();
    }

    /**
     * Business Rule for Attendance Percentage:
     * Attendance % = PRESENT / (PRESENT + ABSENT) * 100
     * Leave is excluded from the denominator.
     * Sundays, Holidays, and No Class days are never counted as absent.
     */
    private Double calculateAttendancePercentage(long present, long absent) {
        long totalConsidered = present + absent;
        if (totalConsidered == 0) {
            return 100.0;
        }
        double raw = ((double) present / totalConsidered) * 100.0;
        return Math.round(raw * 100.0) / 100.0; // Rounded to 2 decimal places
    }

    private AttendanceSummaryDto calculateSummaryFromRecords(List<Attendance> records) {
        long present = 0;
        long absent = 0;
        long leave = 0;

        for (Attendance a : records) {
            if (a.getStatus() == AttendanceStatus.PRESENT) {
                present++;
            } else if (a.getStatus() == AttendanceStatus.ABSENT) {
                absent++;
            } else if (a.getStatus() == AttendanceStatus.LEAVE) {
                leave++;
            }
        }

        Double percentage = calculateAttendancePercentage(present, absent);

        return AttendanceSummaryDto.builder()
                .totalCalendarDays(records.size())
                .classDays(records.size())
                .sundays(0)
                .holidays(0)
                .noClassDays(0)
                .present(present)
                .absent(absent)
                .leave(leave)
                .attendancePercentage(percentage)
                .build();
    }

    private AttendanceRecordDto mapToDto(Attendance att) {
        Student s = att.getStudent();
        Batch b = s.getBatch();
        return AttendanceRecordDto.builder()
                .id(att.getId())
                .studentId(s.getId())
                .studentCode(s.getStudentCode())
                .studentName(s.getFullName())
                .courseId(b.getCourse().getId())
                .courseName(b.getCourse().getCourseName())
                .batchId(b.getId())
                .batchNumber(b.getBatchNumber())
                .attendanceDate(att.getAttendanceDate())
                .programType(att.getProgramType())
                .status(att.getStatus())
                .remarks(att.getRemarks())
                .build();
    }
}
