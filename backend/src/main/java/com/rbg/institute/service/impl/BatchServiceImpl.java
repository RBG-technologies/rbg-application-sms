package com.rbg.institute.service.impl;

import com.rbg.institute.dto.batch.Batch360Dto;
import com.rbg.institute.dto.batch.BatchDto;
import com.rbg.institute.dto.batch.BatchStatusUpdateRequest;
import com.rbg.institute.dto.batch.CreateBatchRequest;
import com.rbg.institute.dto.batch.UpdateBatchRequest;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.BatchService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BatchServiceImpl implements BatchService {

    private final BatchRepository batchRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<BatchDto> getBatches(Long courseId, BatchStatus status, Integer batchNumber, String search, Pageable pageable) {
        return batchRepository.searchBatches(courseId, status, batchNumber, search, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BatchDto> getBatchesByCourseId(Long courseId) {
        return batchRepository.findByCourseIdOrderByBatchNumberAsc(courseId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public BatchDto getBatchById(Long id) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));
        return mapToDto(batch);
    }

    @Override
    @Transactional(readOnly = true)
    public Batch360Dto getBatch360(Long id) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));

        List<Student> students = studentRepository.findByBatchId(id);
        int enrolled = students.size();
        int maxCapacity = batch.getMaxCapacity() != null ? batch.getMaxCapacity() : 30;
        int availableSeats = Math.max(0, maxCapacity - enrolled);
        double occupancyPct = maxCapacity > 0 ? ((double) enrolled / maxCapacity) * 100.0 : 0.0;

        // Attendance aggregation
        double attendanceRate = 0.0;
        List<Object[]> attStats = attendanceRepository.aggregateAttendanceStatusCounts(null, id, null, null, null);
        long present = 0;
        long absent = 0;
        for (Object[] row : attStats) {
            if (row[0] != null) {
                String statusStr = row[0].toString();
                long count = ((Number) row[1]).longValue();
                if ("PRESENT".equalsIgnoreCase(statusStr)) present += count;
                else if ("ABSENT".equalsIgnoreCase(statusStr)) absent += count;
            }
        }
        if (present + absent > 0) {
            attendanceRate = ((double) present / (present + absent)) * 100.0;
        }

        // Exam aggregation
        double examAverage = 0.0;
        List<Object[]> examStats = examAttemptRepository.aggregateExamAttemptStats(null, id);
        if (!examStats.isEmpty() && examStats.get(0)[0] != null) {
            examAverage = ((Number) examStats.get(0)[0]).doubleValue();
        }

        // Fees aggregation
        BigDecimal feesReceivable = BigDecimal.ZERO;
        BigDecimal feesCollected = BigDecimal.ZERO;
        BigDecimal feesPending = BigDecimal.ZERO;
        List<Object[]> feeKpi = studentFeeRepository.aggregateFeeKpi(null, id);
        if (!feeKpi.isEmpty() && feeKpi.get(0) != null) {
            Object[] row = feeKpi.get(0);
            if (row[0] != null) feesReceivable = new BigDecimal(row[0].toString());
            if (row[1] != null) feesCollected = new BigDecimal(row[1].toString());
            if (row[2] != null) feesPending = new BigDecimal(row[2].toString());
        }

        int jobGuaranteeCount = 0;
        List<Batch360Dto.BatchStudentSummaryDto> studentSummaries = new ArrayList<>();
        for (Student s : students) {
            if (Boolean.TRUE.equals(s.getJobGuarantee())) {
                jobGuaranteeCount++;
            }
            studentSummaries.add(Batch360Dto.BatchStudentSummaryDto.builder()
                    .id(s.getId())
                    .studentCode(s.getStudentCode())
                    .fullName(s.getFullName())
                    .phone(s.getPhone())
                    .email(s.getEmail())
                    .status(s.getStatus().name())
                    .jobGuarantee(s.getJobGuarantee())
                    .attendancePercentage(100.0) // default high placeholder until per-student evaluated
                    .examAverage(examAverage)
                    .feeBalance(BigDecimal.ZERO)
                    .build());
        }

        String trainerUserName = (batch.getTrainer() != null) ? batch.getTrainer().getFullName() : null;

        return Batch360Dto.builder()
                .id(batch.getId())
                .batchNumber(batch.getBatchNumber())
                .batchName(batch.getBatchName())
                .courseId(batch.getCourse().getId())
                .courseName(batch.getCourse().getCourseName())
                .courseFee(batch.getCourse().getFee())
                .startDate(batch.getStartDate())
                .endDate(batch.getEndDate())
                .timing(batch.getTiming())
                .status(batch.getStatus())
                .maxCapacity(maxCapacity)
                .enrolledStudents(enrolled)
                .availableSeats(availableSeats)
                .occupancyPercentage(Math.round(occupancyPct * 10.0) / 10.0)
                .trainerUserId(batch.getTrainer() != null ? batch.getTrainer().getId() : null)
                .trainerUserName(trainerUserName)
                .trainerName(batch.getTrainerName())
                .attendanceRate(Math.round(attendanceRate * 10.0) / 10.0)
                .examAverage(Math.round(examAverage * 10.0) / 10.0)
                .totalFeesReceivable(feesReceivable)
                .totalFeesCollected(feesCollected)
                .totalFeesPending(feesPending)
                .jobGuaranteeCount(jobGuaranteeCount)
                .students(studentSummaries)
                .build();
    }

    @Override
    @Transactional
    public BatchDto createBatch(CreateBatchRequest request, Long currentUserId, String ipAddress) {
        if (request.getBatchNumber() <= 0) {
            throw new IllegalArgumentException("Batch number must be positive");
        }

        if (batchRepository.existsByBatchNumber(request.getBatchNumber())) {
            throw new ConflictException("Batch number " + request.getBatchNumber() + " already exists");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        if (!course.getActive()) {
            throw new ConflictException("Cannot create a new batch for an inactive course");
        }

        if (request.getEndDate() != null && request.getStartDate() != null && request.getEndDate().isBefore(request.getStartDate())) {
            throw new IllegalArgumentException("End date cannot precede start date");
        }

        User trainerUser = null;
        if (request.getTrainerUserId() != null) {
            trainerUser = userRepository.findById(request.getTrainerUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Trainer user not found with id: " + request.getTrainerUserId()));
        }

        Batch batch = new Batch();
        batch.setBatchNumber(request.getBatchNumber());
        batch.setBatchName(request.getBatchName().trim());
        batch.setCourse(course);
        batch.setStartDate(request.getStartDate());
        batch.setEndDate(request.getEndDate());
        batch.setTiming(request.getTiming().trim());
        batch.setTrainerName(request.getTrainerName() != null ? request.getTrainerName().trim() : (trainerUser != null ? trainerUser.getFullName() : null));
        batch.setTrainer(trainerUser);
        batch.setMaxCapacity(request.getMaxCapacity() != null && request.getMaxCapacity() > 0 ? request.getMaxCapacity() : 30);
        batch.setStatus(request.getStatus() != null ? request.getStatus() : BatchStatus.PLANNED);
        batch.setCreatedBy(currentUserId);
        batch.setUpdatedBy(currentUserId);

        Batch saved = batchRepository.save(batch);

        auditService.logEvent(
                currentUserId,
                "BATCH_CREATED",
                "Batch",
                saved.getId().toString(),
                null,
                "batchNumber=" + saved.getBatchNumber() + ", capacity=" + saved.getMaxCapacity(),
                ipAddress
        );

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public BatchDto updateBatch(Long id, UpdateBatchRequest request, Long currentUserId, String ipAddress) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));

        if (!batch.getBatchNumber().equals(request.getBatchNumber())) {
            if (batchRepository.existsByBatchNumberAndIdNot(request.getBatchNumber(), id)) {
                throw new ConflictException("Batch number " + request.getBatchNumber() + " already exists");
            }
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        if (!course.getActive() && !batch.getCourse().getId().equals(course.getId())) {
            throw new ConflictException("Cannot move batch to an inactive course");
        }

        if (request.getEndDate() != null && request.getStartDate() != null && request.getEndDate().isBefore(request.getStartDate())) {
            throw new IllegalArgumentException("End date cannot precede start date");
        }

        User trainerUser = null;
        if (request.getTrainerUserId() != null) {
            trainerUser = userRepository.findById(request.getTrainerUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Trainer user not found with id: " + request.getTrainerUserId()));
        }

        String oldValues = "batchName=" + batch.getBatchName() + ", trainer=" + batch.getTrainerName() + ", capacity=" + batch.getMaxCapacity();

        batch.setBatchNumber(request.getBatchNumber());
        batch.setBatchName(request.getBatchName().trim());
        batch.setCourse(course);
        batch.setStartDate(request.getStartDate());
        batch.setEndDate(request.getEndDate());
        batch.setTiming(request.getTiming().trim());
        if (request.getTrainerName() != null) {
            batch.setTrainerName(request.getTrainerName().trim());
        } else if (trainerUser != null) {
            batch.setTrainerName(trainerUser.getFullName());
        }
        batch.setTrainer(trainerUser);
        if (request.getMaxCapacity() != null && request.getMaxCapacity() > 0) {
            batch.setMaxCapacity(request.getMaxCapacity());
        }
        if (request.getStatus() != null) {
            batch.setStatus(request.getStatus());
        }
        batch.setUpdatedBy(currentUserId);

        Batch updated = batchRepository.save(batch);

        String newValues = "batchName=" + updated.getBatchName() + ", trainer=" + updated.getTrainerName() + ", capacity=" + updated.getMaxCapacity();

        auditService.logEvent(
                currentUserId,
                "BATCH_UPDATED",
                "Batch",
                updated.getId().toString(),
                oldValues,
                newValues,
                ipAddress
        );

        return mapToDto(updated);
    }

    @Override
    @Transactional
    public BatchDto updateBatchStatus(Long id, BatchStatusUpdateRequest request, Long currentUserId, String ipAddress) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));

        BatchStatus oldStatus = batch.getStatus();
        BatchStatus newStatus = request.getStatus();

        if (oldStatus == newStatus) {
            return mapToDto(batch);
        }

        if (newStatus == BatchStatus.ACTIVE) {
            if (!batch.getCourse().getActive()) {
                throw new ConflictException("Cannot activate a batch belonging to an inactive course");
            }
        }

        batch.setStatus(newStatus);
        batch.setUpdatedBy(currentUserId);

        Batch updated = batchRepository.save(batch);

        auditService.logEvent(
                currentUserId,
                "BATCH_STATUS_CHANGED",
                "Batch",
                updated.getId().toString(),
                "status=" + oldStatus,
                "status=" + newStatus,
                ipAddress
        );

        return mapToDto(updated);
    }

    private BatchDto mapToDto(Batch batch) {
        long enrolled = studentRepository.countByBatchId(batch.getId());
        int maxCapacity = batch.getMaxCapacity() != null ? batch.getMaxCapacity() : 30;
        int availableSeats = Math.max(0, maxCapacity - (int) enrolled);

        return BatchDto.builder()
                .id(batch.getId())
                .batchNumber(batch.getBatchNumber())
                .batchName(batch.getBatchName())
                .courseId(batch.getCourse().getId())
                .courseName(batch.getCourse().getCourseName())
                .courseFee(batch.getCourse().getFee())
                .startDate(batch.getStartDate())
                .endDate(batch.getEndDate())
                .timing(batch.getTiming())
                .trainerName(batch.getTrainerName())
                .trainerUserId(batch.getTrainer() != null ? batch.getTrainer().getId() : null)
                .trainerUserName(batch.getTrainer() != null ? batch.getTrainer().getFullName() : null)
                .maxCapacity(maxCapacity)
                .enrolledStudents((int) enrolled)
                .availableSeats(availableSeats)
                .status(batch.getStatus())
                .createdAt(batch.getCreatedAt())
                .updatedAt(batch.getUpdatedAt())
                .build();
    }
}
