package com.rbg.institute.service.impl;

import com.rbg.institute.dto.fee.PaymentDto;
import com.rbg.institute.dto.fee.PaymentReceiptDto;
import com.rbg.institute.dto.fee.RecordPaymentRequest;
import com.rbg.institute.dto.fee.VoidPaymentRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.InstallmentStatus;
import com.rbg.institute.enums.PaymentMethod;
import com.rbg.institute.enums.PaymentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final PaymentReceiptSequenceRepository paymentReceiptSequenceRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final com.rbg.institute.service.NotificationService notificationService;

    @Override
    @Transactional
    public PaymentDto recordPayment(RecordPaymentRequest request, Long userId) {
        StudentFee fee = studentFeeRepository.findById(request.getStudentFeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Fee record not found with id: " + request.getStudentFeeId()));

        if (fee.getStatus() == FeeStatus.CANCELLED) {
            throw new ConflictException("Cannot record payment against a cancelled fee record");
        }

        BigDecimal paymentAmount = request.getAmount();
        if (paymentAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero");
        }

        BigDecimal previousBalance = fee.getBalanceAmount();
        if (previousBalance.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ConflictException("Fee is already fully paid. Outstanding balance is zero.");
        }

        if (paymentAmount.compareTo(previousBalance) > 0) {
            throw new IllegalArgumentException("Payment amount (" + paymentAmount + ") cannot exceed outstanding balance (" + previousBalance + ")");
        }

        BigDecimal remainingBalance = previousBalance.subtract(paymentAmount);
        String receiptNumber = generateReceiptNumber();

        Payment payment = new Payment();
        payment.setStudentFee(fee);
        payment.setStudent(fee.getStudent());
        payment.setAmount(paymentAmount);
        payment.setPreviousBalance(previousBalance);
        payment.setRemainingBalance(remainingBalance);
        payment.setPaymentDate(request.getPaymentDate());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setTransactionReference(request.getTransactionReference() != null ? request.getTransactionReference().trim() : null);
        payment.setReceiptNumber(receiptNumber);
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setRemarks(request.getRemarks() != null ? request.getRemarks().trim() : null);
        payment.setCreatedBy(userId);

        Payment savedPayment = paymentRepository.save(payment);

        // Update fee balance and paid amounts
        fee.setPaidAmount(fee.getPaidAmount().add(paymentAmount));
        fee.setBalanceAmount(remainingBalance);

        if (remainingBalance.compareTo(BigDecimal.ZERO) == 0) {
            fee.setStatus(FeeStatus.PAID);
        } else {
            fee.setStatus(FeeStatus.PARTIALLY_PAID);
        }

        // Reallocate to installments
        if (!fee.getInstallments().isEmpty()) {
            BigDecimal unallocated = paymentAmount;
            for (FeeInstallment inst : fee.getInstallments()) {
                if (unallocated.compareTo(BigDecimal.ZERO) <= 0) break;
                if (inst.getStatus() == InstallmentStatus.PAID) continue;

                BigDecimal needed = inst.getBalance();
                if (unallocated.compareTo(needed) >= 0) {
                    inst.setPaidAmount(inst.getAmount());
                    inst.setBalance(BigDecimal.ZERO);
                    inst.setStatus(InstallmentStatus.PAID);
                    unallocated = unallocated.subtract(needed);
                } else {
                    inst.setPaidAmount(inst.getPaidAmount().add(unallocated));
                    inst.setBalance(inst.getBalance().subtract(unallocated));
                    inst.setStatus(InstallmentStatus.PARTIALLY_PAID);
                    unallocated = BigDecimal.ZERO;
                }
            }
        }

        studentFeeRepository.save(fee);

        auditService.logEvent(userId, "PAYMENT_CREATED", "Payment", savedPayment.getId().toString(), null,
                "Recorded payment of " + paymentAmount + " (" + receiptNumber + ") for " + fee.getStudent().getStudentCode(), null);

        try {
            notificationService.notifyPaymentReceived(savedPayment.getId());
        } catch (Exception e) {
            log.warn("Fail-safe: Failed to trigger notification for payment {}: {}", savedPayment.getId(), e.getMessage());
        }

        return mapToDto(savedPayment);
    }

    @Override
    @Transactional
    public PaymentDto voidPayment(Long paymentId, VoidPaymentRequest request, Long userId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + paymentId));

        if (payment.getStatus() == PaymentStatus.VOIDED) {
            throw new ConflictException("Payment is already voided");
        }

        StudentFee fee = payment.getStudentFee();

        payment.setStatus(PaymentStatus.VOIDED);
        payment.setVoidReason(request.getReason().trim());
        payment.setVoidedAt(LocalDateTime.now());
        payment.setVoidedBy(userId);
        payment.setUpdatedBy(userId);

        Payment updatedPayment = paymentRepository.save(payment);

        // Recompute fee balances from all valid SUCCESS payments
        List<Payment> validPayments = paymentRepository.findByStudentFeeIdAndStatus(fee.getId(), PaymentStatus.SUCCESS);
        BigDecimal newTotalPaid = validPayments.stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        fee.setPaidAmount(newTotalPaid);
        BigDecimal newBalance = fee.getFinalAmount().subtract(newTotalPaid);
        if (newBalance.compareTo(BigDecimal.ZERO) < 0) newBalance = BigDecimal.ZERO;
        fee.setBalanceAmount(newBalance);

        if (newBalance.compareTo(BigDecimal.ZERO) == 0) {
            fee.setStatus(FeeStatus.PAID);
        } else if (newTotalPaid.compareTo(BigDecimal.ZERO) > 0) {
            fee.setStatus(FeeStatus.PARTIALLY_PAID);
        } else if (fee.getDueDate() != null && fee.getDueDate().isBefore(LocalDate.now())) {
            fee.setStatus(FeeStatus.OVERDUE);
        } else {
            fee.setStatus(FeeStatus.PENDING);
        }

        // Reallocate to installments from scratch based on valid payments
        if (!fee.getInstallments().isEmpty()) {
            BigDecimal unallocated = newTotalPaid;
            for (FeeInstallment inst : fee.getInstallments()) {
                if (unallocated.compareTo(BigDecimal.ZERO) <= 0) {
                    inst.setPaidAmount(BigDecimal.ZERO);
                    inst.setBalance(inst.getAmount());
                    inst.setStatus(inst.getDueDate().isBefore(LocalDate.now()) ? InstallmentStatus.OVERDUE : InstallmentStatus.PENDING);
                } else if (unallocated.compareTo(inst.getAmount()) >= 0) {
                    inst.setPaidAmount(inst.getAmount());
                    inst.setBalance(BigDecimal.ZERO);
                    inst.setStatus(InstallmentStatus.PAID);
                    unallocated = unallocated.subtract(inst.getAmount());
                } else {
                    inst.setPaidAmount(unallocated);
                    inst.setBalance(inst.getAmount().subtract(unallocated));
                    inst.setStatus(InstallmentStatus.PARTIALLY_PAID);
                    unallocated = BigDecimal.ZERO;
                }
            }
        }

        studentFeeRepository.save(fee);

        auditService.logEvent(userId, "PAYMENT_VOIDED", "Payment", paymentId.toString(), null,
                "Voided payment " + payment.getReceiptNumber() + ": " + request.getReason(), null);

        return mapToDto(updatedPayment);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PaymentDto> searchPayments(
            String search,
            Long courseId,
            Long batchId,
            PaymentMethod method,
            PaymentStatus status,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable
    ) {
        return paymentRepository.searchPayments(search, courseId, batchId, method, status, startDate, endDate, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentDto getPaymentById(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + id));
        return mapToDto(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentDto> getPaymentsByStudentId(Long studentId) {
        return paymentRepository.findByStudentIdOrderByPaymentDateDescIdDesc(studentId).stream()
                .map(this::mapToDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentReceiptDto getReceiptByPaymentId(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + paymentId));
        return mapToReceiptDto(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentReceiptDto getReceiptByReceiptNumber(String receiptNumber) {
        Payment payment = paymentRepository.findByReceiptNumber(receiptNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Payment receipt not found: " + receiptNumber));
        return mapToReceiptDto(payment);
    }

    private synchronized String generateReceiptNumber() {
        paymentReceiptSequenceRepository.incrementSequence();
        Long currentVal = paymentReceiptSequenceRepository.getCurrentVal().orElse(1L);
        return String.format("RBG-PAY-%06d", currentVal);
    }

    private PaymentDto mapToDto(Payment p) {
        String createdByName = null;
        if (p.getCreatedBy() != null) {
            createdByName = userRepository.findById(p.getCreatedBy()).map(User::getFullName).orElse(null);
        }
        String voidedByName = null;
        if (p.getVoidedBy() != null) {
            voidedByName = userRepository.findById(p.getVoidedBy()).map(User::getFullName).orElse(null);
        }

        return PaymentDto.builder()
                .id(p.getId())
                .studentFeeId(p.getStudentFee().getId())
                .studentId(p.getStudent().getId())
                .studentCode(p.getStudent().getStudentCode())
                .studentName(p.getStudent().getFullName())
                .feeDescription(p.getStudentFee().getDescription())
                .feeType(p.getStudentFee().getFeeType().name())
                .amount(p.getAmount())
                .previousBalance(p.getPreviousBalance())
                .remainingBalance(p.getRemainingBalance())
                .paymentDate(p.getPaymentDate())
                .paymentMethod(p.getPaymentMethod())
                .transactionReference(p.getTransactionReference())
                .receiptNumber(p.getReceiptNumber())
                .status(p.getStatus())
                .voidReason(p.getVoidReason())
                .voidedAt(p.getVoidedAt())
                .voidedByName(voidedByName)
                .remarks(p.getRemarks())
                .createdAt(p.getCreatedAt())
                .createdByName(createdByName)
                .build();
    }

    private PaymentReceiptDto mapToReceiptDto(Payment p) {
        Student s = p.getStudent();
        StudentFee sf = p.getStudentFee();

        String collectedBy = "Accounts Admin";
        if (p.getCreatedBy() != null) {
            collectedBy = userRepository.findById(p.getCreatedBy()).map(User::getFullName).orElse("Accounts Admin");
        }

        String courseName = sf.getCourse() != null ? sf.getCourse().getCourseName() :
                (s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getCourseName() : "-");
        String batchName = sf.getBatch() != null ? sf.getBatch().getBatchName() :
                (s.getBatch() != null ? s.getBatch().getBatchName() : "-");

        return PaymentReceiptDto.builder()
                .instituteName("RBG Technologies")
                .instituteAddress("Phase 1, Hitech City, Hyderabad, Telangana, 500081")
                .institutePhone("+91 98765 43210")
                .receiptNumber(p.getReceiptNumber())
                .paymentId(p.getId())
                .studentId(s.getId())
                .studentCode(s.getStudentCode())
                .studentName(s.getFullName())
                .studentEmail(s.getEmail())
                .studentPhone(s.getPhone())
                .courseName(courseName)
                .batchName(batchName)
                .feeType(sf.getFeeType().name())
                .feeDescription(sf.getDescription())
                .paymentDate(p.getPaymentDate())
                .paymentMethod(p.getPaymentMethod())
                .transactionReference(p.getTransactionReference())
                .amountPaid(p.getAmount())
                .previousBalance(p.getPreviousBalance())
                .remainingBalance(p.getRemainingBalance())
                .collectedBy(collectedBy)
                .status(p.getStatus())
                .remarks(p.getRemarks())
                .issuedAt(p.getCreatedAt())
                .build();
    }
}
