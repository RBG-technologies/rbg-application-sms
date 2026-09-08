package com.rbg.institute.service;

import com.rbg.institute.dto.fee.*;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.FeeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface FeeService {

    StudentFeeDto createFee(CreateStudentFeeRequest request, Long userId);

    StudentFeeDto updateFee(Long id, UpdateStudentFeeRequest request, Long userId);

    StudentFeeDto cancelFee(Long id, String reason, Long userId);

    int assignBatchFee(BatchAssignFeeRequest request, Long userId);

    Page<StudentFeeSummaryDto> searchFees(
            String search,
            Long courseId,
            Long batchId,
            FeeType feeType,
            FeeStatus status,
            Pageable pageable
    );

    StudentFeeDto getFeeById(Long id);

    List<StudentFeeDto> getFeesByStudentId(Long studentId);

    StudentFeeProfileDto getStudentFeeProfile(Long studentId);

    void refreshFeeStatusAndBalances(Long studentFeeId);
}
