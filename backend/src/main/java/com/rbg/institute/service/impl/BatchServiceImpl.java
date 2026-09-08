package com.rbg.institute.service.impl;

import com.rbg.institute.dto.batch.BatchDto;
import com.rbg.institute.dto.batch.BatchStatusUpdateRequest;
import com.rbg.institute.dto.batch.CreateBatchRequest;
import com.rbg.institute.dto.batch.UpdateBatchRequest;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.BatchService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BatchServiceImpl implements BatchService {

    private final BatchRepository batchRepository;
    private final CourseRepository courseRepository;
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

        Batch batch = new Batch();
        batch.setBatchNumber(request.getBatchNumber());
        batch.setBatchName(request.getBatchName().trim());
        batch.setCourse(course);
        batch.setStartDate(request.getStartDate());
        batch.setEndDate(request.getEndDate());
        batch.setTiming(request.getTiming().trim());
        batch.setTrainerName(request.getTrainerName() != null ? request.getTrainerName().trim() : null);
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
                String.format("Batch %d (%s) created under course %s", saved.getBatchNumber(), saved.getBatchName(), course.getCourseName()),
                ipAddress
        );

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public BatchDto updateBatch(Long id, UpdateBatchRequest request, Long currentUserId, String ipAddress) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));

        if (request.getBatchNumber() <= 0) {
            throw new IllegalArgumentException("Batch number must be positive");
        }

        if (batchRepository.existsByBatchNumberAndIdNot(request.getBatchNumber(), id)) {
            throw new ConflictException("Batch number " + request.getBatchNumber() + " already exists");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        if (request.getEndDate() != null && request.getStartDate() != null && request.getEndDate().isBefore(request.getStartDate())) {
            throw new IllegalArgumentException("End date cannot precede start date");
        }

        String oldValues = String.format("batchNumber=%d, course=%s, status=%s",
                batch.getBatchNumber(), batch.getCourse().getCourseName(), batch.getStatus());

        batch.setBatchNumber(request.getBatchNumber());
        batch.setBatchName(request.getBatchName().trim());
        batch.setCourse(course);
        batch.setStartDate(request.getStartDate());
        batch.setEndDate(request.getEndDate());
        batch.setTiming(request.getTiming().trim());
        batch.setTrainerName(request.getTrainerName() != null ? request.getTrainerName().trim() : null);
        if (request.getStatus() != null) {
            batch.setStatus(request.getStatus());
        }
        batch.setUpdatedBy(currentUserId);

        Batch updated = batchRepository.save(batch);

        String newValues = String.format("batchNumber=%d, course=%s, status=%s",
                updated.getBatchNumber(), updated.getCourse().getCourseName(), updated.getStatus());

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

        if (oldStatus == BatchStatus.COMPLETED && newStatus == BatchStatus.PLANNED) {
            throw new IllegalArgumentException("Cannot transition a COMPLETED batch back to PLANNED");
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
                .status(batch.getStatus())
                .createdAt(batch.getCreatedAt())
                .updatedAt(batch.getUpdatedAt())
                .build();
    }
}
