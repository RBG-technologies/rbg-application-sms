package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.fee.PaymentDto;
import com.rbg.institute.dto.fee.PaymentReceiptDto;
import com.rbg.institute.dto.fee.StudentFeeProfileDto;
import com.rbg.institute.entity.Student;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.FeeService;
import com.rbg.institute.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student/fees")
@RequiredArgsConstructor
public class StudentSelfFeeController {

    private final FeeService feeService;
    private final PaymentService paymentService;
    private final StudentRepository studentRepository;

    @GetMapping({"/my-profile", "/my-fees"})
    @PreAuthorize("hasAuthority('STUDENT_FEE_VIEW')")
    public ResponseEntity<ApiResponse<StudentFeeProfileDto>> getMyFeeProfile(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveCurrentStudent(userDetails);
        StudentFeeProfileDto profile = feeService.getStudentFeeProfile(student.getId());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @GetMapping("/my-payments")
    @PreAuthorize("hasAuthority('STUDENT_FEE_VIEW')")
    public ResponseEntity<ApiResponse<List<PaymentDto>>> getMyPayments(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveCurrentStudent(userDetails);
        List<PaymentDto> payments = paymentService.getPaymentsByStudentId(student.getId());
        return ResponseEntity.ok(ApiResponse.success(payments));
    }

    @GetMapping("/my-receipts/{receiptNumber}")
    @PreAuthorize("hasAuthority('PAYMENT_RECEIPT_VIEW')")
    public ResponseEntity<ApiResponse<PaymentReceiptDto>> getMyReceipt(
            @PathVariable String receiptNumber,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveCurrentStudent(userDetails);
        PaymentReceiptDto receipt = paymentService.getReceiptByReceiptNumber(receiptNumber);

        // Security rule: Student can only access their own receipt
        if (!receipt.getStudentId().equals(student.getId())) {
            throw new AccessDeniedException("You do not have permission to view receipts belonging to other students");
        }

        return ResponseEntity.ok(ApiResponse.success(receipt));
    }

    private Student resolveCurrentStudent(CustomUserDetails userDetails) {
        if (userDetails == null) {
            throw new AccessDeniedException("Authentication required");
        }

        return studentRepository.findByUserId(userDetails.getId())
                .or(() -> studentRepository.findByStudentCode(userDetails.getUsername()))
                .or(() -> studentRepository.findByEmail(userDetails.getEmail()))
                .orElseThrow(() -> new ResourceNotFoundException("No active student record mapped to user account: " + userDetails.getUsername()));
    }
}
