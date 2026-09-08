package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.fee.PaymentDto;
import com.rbg.institute.dto.fee.PaymentReceiptDto;
import com.rbg.institute.dto.fee.RecordPaymentRequest;
import com.rbg.institute.dto.fee.VoidPaymentRequest;
import com.rbg.institute.enums.PaymentMethod;
import com.rbg.institute.enums.PaymentStatus;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping
    @PreAuthorize("hasAuthority('PAYMENT_CREATE')")
    public ResponseEntity<ApiResponse<PaymentDto>> recordPayment(
            @Valid @RequestBody RecordPaymentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        PaymentDto payment = paymentService.recordPayment(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Payment recorded successfully", payment));
    }

    @PostMapping("/{id}/void")
    @PreAuthorize("hasAuthority('PAYMENT_DELETE')")
    public ResponseEntity<ApiResponse<PaymentDto>> voidPayment(
            @PathVariable Long id,
            @Valid @RequestBody VoidPaymentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        PaymentDto payment = paymentService.voidPayment(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success("Payment voided successfully", payment));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('PAYMENT_VIEW')")
    public ResponseEntity<ApiResponse<Page<PaymentDto>>> searchPayments(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) PaymentMethod method,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<PaymentDto> payments = paymentService.searchPayments(search, courseId, batchId, method, status, startDate, endDate, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(ApiResponse.success(payments));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('PAYMENT_VIEW')")
    public ResponseEntity<ApiResponse<PaymentDto>> getPaymentById(@PathVariable Long id) {
        PaymentDto payment = paymentService.getPaymentById(id);
        return ResponseEntity.ok(ApiResponse.success(payment));
    }

    @GetMapping("/{id}/receipt")
    @PreAuthorize("hasAuthority('PAYMENT_RECEIPT_VIEW')")
    public ResponseEntity<ApiResponse<PaymentReceiptDto>> getReceiptByPaymentId(@PathVariable Long id) {
        PaymentReceiptDto receipt = paymentService.getReceiptByPaymentId(id);
        return ResponseEntity.ok(ApiResponse.success(receipt));
    }

    @GetMapping("/receipts/{receiptNumber}")
    @PreAuthorize("hasAuthority('PAYMENT_RECEIPT_VIEW')")
    public ResponseEntity<ApiResponse<PaymentReceiptDto>> getReceiptByReceiptNumber(@PathVariable String receiptNumber) {
        PaymentReceiptDto receipt = paymentService.getReceiptByReceiptNumber(receiptNumber);
        return ResponseEntity.ok(ApiResponse.success(receipt));
    }
}
