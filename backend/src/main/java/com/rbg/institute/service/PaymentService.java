package com.rbg.institute.service;

import com.rbg.institute.dto.fee.PaymentDto;
import com.rbg.institute.dto.fee.PaymentReceiptDto;
import com.rbg.institute.dto.fee.RecordPaymentRequest;
import com.rbg.institute.dto.fee.VoidPaymentRequest;
import com.rbg.institute.enums.PaymentMethod;
import com.rbg.institute.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;

public interface PaymentService {

    PaymentDto recordPayment(RecordPaymentRequest request, Long userId);

    PaymentDto voidPayment(Long paymentId, VoidPaymentRequest request, Long userId);

    Page<PaymentDto> searchPayments(
            String search,
            Long courseId,
            Long batchId,
            PaymentMethod method,
            PaymentStatus status,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable
    );

    PaymentDto getPaymentById(Long id);

    List<PaymentDto> getPaymentsByStudentId(Long studentId);

    PaymentReceiptDto getReceiptByPaymentId(Long paymentId);

    PaymentReceiptDto getReceiptByReceiptNumber(String receiptNumber);
}
