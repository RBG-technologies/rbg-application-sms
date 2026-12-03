package com.rbg.institute.service;

import com.rbg.institute.dto.batch.Batch360Dto;
import com.rbg.institute.dto.batch.BatchDto;
import com.rbg.institute.dto.batch.BatchStatusUpdateRequest;
import com.rbg.institute.dto.batch.CreateBatchRequest;
import com.rbg.institute.dto.batch.UpdateBatchRequest;
import com.rbg.institute.enums.BatchStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface BatchService {

    Page<BatchDto> getBatches(Long courseId, BatchStatus status, Integer batchNumber, String search, Pageable pageable);

    List<BatchDto> getBatchesByCourseId(Long courseId);

    BatchDto getBatchById(Long id);

    Batch360Dto getBatch360(Long id);

    BatchDto createBatch(CreateBatchRequest request, Long currentUserId, String ipAddress);

    BatchDto updateBatch(Long id, UpdateBatchRequest request, Long currentUserId, String ipAddress);

    BatchDto updateBatchStatus(Long id, BatchStatusUpdateRequest request, Long currentUserId, String ipAddress);
}
