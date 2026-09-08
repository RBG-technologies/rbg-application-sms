package com.rbg.institute.service.impl;

import com.rbg.institute.dto.fee.*;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.FeeType;
import com.rbg.institute.enums.InstallmentStatus;
import com.rbg.institute.enums.PaymentStatus;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.FeeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FeeServiceImpl implements FeeService {

    private final StudentFeeRepository studentFeeRepository;
    private final FeeInstallmentRepository feeInstallmentRepository;
    private final PaymentRepository paymentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Override
    @Transactional
    public StudentFeeDto createFee(CreateStudentFeeRequest request, Long userId) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.getStudentId()));

        Course course = null;
        if (request.getCourseId() != null) {
            course = courseRepository.findById(request.getCourseId())
                    .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));
        } else if (student.getBatch() != null && student.getBatch().getCourse() != null) {
            course = student.getBatch().getCourse();
        }

        Batch batch = null;
        if (request.getBatchId() != null) {
            batch = batchRepository.findById(request.getBatchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));
        } else if (student.getBatch() != null) {
            batch = student.getBatch();
        }

        // Validate amounts
        BigDecimal originalAmount = request.getOriginalAmount();
        BigDecimal discountAmount = request.getDiscountAmount() != null ? request.getDiscountAmount() : BigDecimal.ZERO;

        if (originalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Original fee amount must be greater than zero");
        }
        if (discountAmount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Discount amount cannot be negative");
        }
        if (discountAmount.compareTo(originalAmount) > 0) {
            throw new IllegalArgumentException("Discount amount cannot exceed original fee amount");
        }

        BigDecimal finalAmount = originalAmount.subtract(discountAmount);

        // Prevent duplicate active fee
        if (request.getFeeType() == FeeType.COURSE_FEE && course != null) {
            if (studentFeeRepository.existsByStudentIdAndFeeTypeAndCourseId(student.getId(), FeeType.COURSE_FEE, course.getId())) {
                throw new ConflictException("Student already has an active Course Fee assigned for " + course.getCourseName());
            }
        } else if (request.getFeeType() == FeeType.JOB_GUARANTEE_FEE) {
            if (studentFeeRepository.existsByStudentIdAndFeeType(student.getId(), FeeType.JOB_GUARANTEE_FEE)) {
                throw new ConflictException("Student already has an active Job Guarantee Fee assigned");
            }
        }

        StudentFee fee = new StudentFee();
        fee.setStudent(student);
        fee.setFeeType(request.getFeeType());
        fee.setCourse(course);
        fee.setBatch(batch);
        fee.setDescription(request.getDescription() != null ? request.getDescription().trim() : getDefaultDescription(request.getFeeType(), course));
        fee.setOriginalAmount(originalAmount);
        fee.setDiscountAmount(discountAmount);
        fee.setFinalAmount(finalAmount);
        fee.setPaidAmount(BigDecimal.ZERO);
        fee.setBalanceAmount(finalAmount);
        fee.setDueDate(request.getDueDate());
        fee.setCreatedBy(userId);

        if (finalAmount.compareTo(BigDecimal.ZERO) == 0) {
            fee.setStatus(FeeStatus.PAID);
        } else if (request.getDueDate() != null && request.getDueDate().isBefore(LocalDate.now())) {
            fee.setStatus(FeeStatus.OVERDUE);
        } else {
            fee.setStatus(FeeStatus.PENDING);
        }

        // Validate and attach installments if provided
        if (request.getInstallments() != null && !request.getInstallments().isEmpty()) {
            BigDecimal installmentTotal = request.getInstallments().stream()
                    .map(CreateInstallmentItemRequest::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            if (installmentTotal.compareTo(finalAmount) != 0) {
                throw new IllegalArgumentException("Sum of installments (" + installmentTotal + ") must equal final payable fee amount (" + finalAmount + ")");
            }

            for (CreateInstallmentItemRequest instReq : request.getInstallments()) {
                FeeInstallment inst = new FeeInstallment();
                inst.setStudentFee(fee);
                inst.setInstallmentNumber(instReq.getInstallmentNumber());
                inst.setDueDate(instReq.getDueDate());
                inst.setAmount(instReq.getAmount());
                inst.setPaidAmount(BigDecimal.ZERO);
                inst.setBalance(instReq.getAmount());
                inst.setStatus(instReq.getDueDate().isBefore(LocalDate.now()) ? InstallmentStatus.OVERDUE : InstallmentStatus.PENDING);
                inst.setCreatedBy(userId);
                fee.getInstallments().add(inst);
            }
        }

        StudentFee saved = studentFeeRepository.save(fee);
        auditService.logEvent(userId, "FEE_CREATED", "StudentFee", saved.getId().toString(), null,
                "Created " + saved.getFeeType() + " for " + student.getStudentCode() + " (" + saved.getFinalAmount() + ")", null);

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public StudentFeeDto updateFee(Long id, UpdateStudentFeeRequest request, Long userId) {
        StudentFee fee = studentFeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fee not found with id: " + id));

        if (fee.getStatus() == FeeStatus.CANCELLED) {
            throw new ConflictException("Cannot modify a cancelled fee record");
        }

        if (request.getDescription() != null) {
            fee.setDescription(request.getDescription().trim());
        }
        if (request.getDueDate() != null) {
            fee.setDueDate(request.getDueDate());
        }

        if (request.getDiscountAmount() != null) {
            BigDecimal newDiscount = request.getDiscountAmount();
            if (newDiscount.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Discount amount cannot be negative");
            }
            if (newDiscount.compareTo(fee.getOriginalAmount()) > 0) {
                throw new IllegalArgumentException("Discount amount cannot exceed original amount (" + fee.getOriginalAmount() + ")");
            }

            BigDecimal newFinal = fee.getOriginalAmount().subtract(newDiscount);
            if (newFinal.compareTo(fee.getPaidAmount()) < 0) {
                throw new IllegalArgumentException("Final fee (" + newFinal + ") cannot be reduced below already paid amount (" + fee.getPaidAmount() + ")");
            }

            fee.setDiscountAmount(newDiscount);
            fee.setFinalAmount(newFinal);
            fee.setBalanceAmount(newFinal.subtract(fee.getPaidAmount()));
        }

        fee.setUpdatedBy(userId);
        refreshFeeStatus(fee);

        StudentFee updated = studentFeeRepository.save(fee);
        auditService.logEvent(userId, "FEE_UPDATED", "StudentFee", updated.getId().toString(), null,
                "Updated fee " + updated.getId() + " for " + updated.getStudent().getStudentCode(), null);

        return mapToDto(updated);
    }

    @Override
    @Transactional
    public StudentFeeDto cancelFee(Long id, String reason, Long userId) {
        StudentFee fee = studentFeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fee not found with id: " + id));

        long validPaymentCount = paymentRepository.findByStudentFeeIdAndStatus(id, PaymentStatus.SUCCESS).size();
        if (validPaymentCount > 0) {
            throw new ConflictException("Cannot cancel a fee with recorded payments. Void all active payments first.");
        }

        fee.setStatus(FeeStatus.CANCELLED);
        fee.setUpdatedBy(userId);

        StudentFee cancelled = studentFeeRepository.save(fee);
        auditService.logEvent(userId, "FEE_CANCELLED", "StudentFee", id.toString(), null,
                "Cancelled fee: " + reason, null);

        return mapToDto(cancelled);
    }

    @Override
    @Transactional
    public int assignBatchFee(BatchAssignFeeRequest request, Long userId) {
        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        List<Student> students = studentRepository.findByBatchId(batch.getId()).stream()
                .filter(s -> s.getStatus() == StudentStatus.ACTIVE)
                .toList();

        int createdCount = 0;
        for (Student student : students) {
            // Check if already assigned
            if (request.getFeeType() == FeeType.COURSE_FEE &&
                    studentFeeRepository.existsByStudentIdAndFeeTypeAndCourseId(student.getId(), FeeType.COURSE_FEE, course.getId())) {
                continue;
            }
            if (request.getFeeType() == FeeType.JOB_GUARANTEE_FEE &&
                    studentFeeRepository.existsByStudentIdAndFeeType(student.getId(), FeeType.JOB_GUARANTEE_FEE)) {
                continue;
            }

            CreateStudentFeeRequest feeReq = CreateStudentFeeRequest.builder()
                    .studentId(student.getId())
                    .feeType(request.getFeeType())
                    .courseId(course.getId())
                    .batchId(batch.getId())
                    .description(request.getDescription())
                    .originalAmount(request.getOriginalAmount())
                    .discountAmount(request.getDiscountAmount())
                    .dueDate(request.getDueDate())
                    .build();

            createFee(feeReq, userId);
            createdCount++;
        }

        auditService.logEvent(userId, "BATCH_FEE_ASSIGNED", "Batch", batch.getId().toString(), null,
                "Assigned " + request.getFeeType() + " to " + createdCount + " active students in Batch " + batch.getBatchNumber(), null);

        return createdCount;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<StudentFeeSummaryDto> searchFees(
            String search,
            Long courseId,
            Long batchId,
            FeeType feeType,
            FeeStatus status,
            Pageable pageable
    ) {
        return studentFeeRepository.searchFees(search, courseId, batchId, feeType, status, pageable)
                .map(this::mapToSummaryDto);
    }

    @Override
    @Transactional(readOnly = true)
    public StudentFeeDto getFeeById(Long id) {
        StudentFee fee = studentFeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fee not found with id: " + id));
        return mapToDto(fee);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentFeeDto> getFeesByStudentId(Long studentId) {
        return studentFeeRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public StudentFeeProfileDto getStudentFeeProfile(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        List<StudentFee> feeEntities = studentFeeRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        List<StudentFeeDto> feeDtos = feeEntities.stream().map(this::mapToDto).toList();
        List<Payment> paymentEntities = paymentRepository.findByStudentIdOrderByPaymentDateDescIdDesc(studentId);
        List<PaymentDto> paymentDtos = paymentEntities.stream().map(this::mapPaymentToDto).toList();

        BigDecimal totalCourseFee = BigDecimal.ZERO;
        BigDecimal totalJobGuaranteeFee = BigDecimal.ZERO;
        BigDecimal totalFees = BigDecimal.ZERO;
        BigDecimal totalPaid = BigDecimal.ZERO;
        BigDecimal totalBalance = BigDecimal.ZERO;

        for (StudentFee sf : feeEntities) {
            if (sf.getStatus() == FeeStatus.CANCELLED) continue;

            totalFees = totalFees.add(sf.getFinalAmount());
            totalPaid = totalPaid.add(sf.getPaidAmount());
            totalBalance = totalBalance.add(sf.getBalanceAmount());

            if (sf.getFeeType() == FeeType.COURSE_FEE) {
                totalCourseFee = totalCourseFee.add(sf.getFinalAmount());
            } else if (sf.getFeeType() == FeeType.JOB_GUARANTEE_FEE) {
                totalJobGuaranteeFee = totalJobGuaranteeFee.add(sf.getFinalAmount());
            }
        }

        FeeStatus overallStatus = FeeStatus.PENDING;
        if (totalFees.compareTo(BigDecimal.ZERO) == 0) {
            overallStatus = FeeStatus.PENDING;
        } else if (totalBalance.compareTo(BigDecimal.ZERO) == 0) {
            overallStatus = FeeStatus.PAID;
        } else if (totalPaid.compareTo(BigDecimal.ZERO) > 0) {
            overallStatus = FeeStatus.PARTIALLY_PAID;
        } else {
            boolean anyOverdue = feeEntities.stream().anyMatch(f -> f.getStatus() == FeeStatus.OVERDUE);
            overallStatus = anyOverdue ? FeeStatus.OVERDUE : FeeStatus.PENDING;
        }

        // Find next upcoming installment
        FeeInstallmentDto nextInstallment = feeEntities.stream()
                .flatMap(f -> f.getInstallments().stream())
                .filter(i -> i.getStatus() == InstallmentStatus.PENDING || i.getStatus() == InstallmentStatus.PARTIALLY_PAID || i.getStatus() == InstallmentStatus.OVERDUE)
                .sorted(Comparator.comparing(FeeInstallment::getDueDate))
                .findFirst()
                .map(this::mapInstallmentToDto)
                .orElse(null);

        return StudentFeeProfileDto.builder()
                .studentId(student.getId())
                .studentCode(student.getStudentCode())
                .studentName(student.getFullName())
                .studentEmail(student.getEmail())
                .studentPhone(student.getPhone())
                .courseName(student.getBatch() != null && student.getBatch().getCourse() != null ? student.getBatch().getCourse().getCourseName() : null)
                .batchName(student.getBatch() != null ? student.getBatch().getBatchName() : null)
                .jobGuaranteeEnrolled(Boolean.TRUE.equals(student.getJobGuarantee()))
                .totalCourseFee(totalCourseFee)
                .totalJobGuaranteeFee(totalJobGuaranteeFee)
                .totalFees(totalFees)
                .totalPaid(totalPaid)
                .totalBalance(totalBalance)
                .overallStatus(overallStatus)
                .nextInstallmentDue(nextInstallment)
                .fees(feeDtos)
                .payments(paymentDtos)
                .build();
    }

    @Override
    @Transactional
    public void refreshFeeStatusAndBalances(Long studentFeeId) {
        StudentFee fee = studentFeeRepository.findById(studentFeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Fee not found with id: " + studentFeeId));

        if (fee.getStatus() == FeeStatus.CANCELLED) return;

        List<Payment> successfulPayments = paymentRepository.findByStudentFeeIdAndStatus(studentFeeId, PaymentStatus.SUCCESS);
        BigDecimal totalPaid = successfulPayments.stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        fee.setPaidAmount(totalPaid);
        BigDecimal balance = fee.getFinalAmount().subtract(totalPaid);
        if (balance.compareTo(BigDecimal.ZERO) < 0) balance = BigDecimal.ZERO;
        fee.setBalanceAmount(balance);

        // Reallocate to installments if any
        if (!fee.getInstallments().isEmpty()) {
            BigDecimal unallocatedPaid = totalPaid;
            for (FeeInstallment inst : fee.getInstallments()) {
                if (unallocatedPaid.compareTo(BigDecimal.ZERO) <= 0) {
                    inst.setPaidAmount(BigDecimal.ZERO);
                    inst.setBalance(inst.getAmount());
                    inst.setStatus(inst.getDueDate().isBefore(LocalDate.now()) ? InstallmentStatus.OVERDUE : InstallmentStatus.PENDING);
                } else if (unallocatedPaid.compareTo(inst.getAmount()) >= 0) {
                    inst.setPaidAmount(inst.getAmount());
                    inst.setBalance(BigDecimal.ZERO);
                    inst.setStatus(InstallmentStatus.PAID);
                    unallocatedPaid = unallocatedPaid.subtract(inst.getAmount());
                } else {
                    inst.setPaidAmount(unallocatedPaid);
                    inst.setBalance(inst.getAmount().subtract(unallocatedPaid));
                    inst.setStatus(InstallmentStatus.PARTIALLY_PAID);
                    unallocatedPaid = BigDecimal.ZERO;
                }
            }
        }

        refreshFeeStatus(fee);
        studentFeeRepository.save(fee);
    }

    private void refreshFeeStatus(StudentFee fee) {
        if (fee.getStatus() == FeeStatus.CANCELLED || fee.getStatus() == FeeStatus.WAIVED) return;

        if (fee.getBalanceAmount().compareTo(BigDecimal.ZERO) == 0) {
            fee.setStatus(FeeStatus.PAID);
        } else if (fee.getPaidAmount().compareTo(BigDecimal.ZERO) > 0) {
            fee.setStatus(FeeStatus.PARTIALLY_PAID);
        } else if (fee.getDueDate() != null && fee.getDueDate().isBefore(LocalDate.now())) {
            fee.setStatus(FeeStatus.OVERDUE);
        } else {
            fee.setStatus(FeeStatus.PENDING);
        }
    }

    private String getDefaultDescription(FeeType feeType, Course course) {
        if (feeType == FeeType.COURSE_FEE) {
            return (course != null ? course.getCourseName() : "Course") + " Tuition Fee";
        } else if (feeType == FeeType.JOB_GUARANTEE_FEE) {
            return "Job Guarantee Program Fee";
        }
        return "Miscellaneous Academic Fee";
    }

    private StudentFeeDto mapToDto(StudentFee sf) {
        return StudentFeeDto.builder()
                .id(sf.getId())
                .studentId(sf.getStudent().getId())
                .studentCode(sf.getStudent().getStudentCode())
                .studentName(sf.getStudent().getFullName())
                .studentPhone(sf.getStudent().getPhone())
                .studentEmail(sf.getStudent().getEmail())
                .feeType(sf.getFeeType())
                .courseId(sf.getCourse() != null ? sf.getCourse().getId() : null)
                .courseName(sf.getCourse() != null ? sf.getCourse().getCourseName() : null)
                .batchId(sf.getBatch() != null ? sf.getBatch().getId() : null)
                .batchName(sf.getBatch() != null ? sf.getBatch().getBatchName() : null)
                .description(sf.getDescription())
                .originalAmount(sf.getOriginalAmount())
                .discountAmount(sf.getDiscountAmount())
                .finalAmount(sf.getFinalAmount())
                .paidAmount(sf.getPaidAmount())
                .balanceAmount(sf.getBalanceAmount())
                .dueDate(sf.getDueDate())
                .status(sf.getStatus())
                .installments(sf.getInstallments().stream().map(this::mapInstallmentToDto).toList())
                .payments(sf.getPayments().stream().map(this::mapPaymentToDto).toList())
                .createdAt(sf.getCreatedAt())
                .updatedAt(sf.getUpdatedAt())
                .build();
    }

    private StudentFeeSummaryDto mapToSummaryDto(StudentFee sf) {
        return StudentFeeSummaryDto.builder()
                .id(sf.getId())
                .studentId(sf.getStudent().getId())
                .studentCode(sf.getStudent().getStudentCode())
                .studentName(sf.getStudent().getFullName())
                .studentPhone(sf.getStudent().getPhone())
                .feeType(sf.getFeeType())
                .courseName(sf.getCourse() != null ? sf.getCourse().getCourseName() : null)
                .batchName(sf.getBatch() != null ? sf.getBatch().getBatchName() : null)
                .description(sf.getDescription())
                .originalAmount(sf.getOriginalAmount())
                .discountAmount(sf.getDiscountAmount())
                .finalAmount(sf.getFinalAmount())
                .paidAmount(sf.getPaidAmount())
                .balanceAmount(sf.getBalanceAmount())
                .dueDate(sf.getDueDate())
                .status(sf.getStatus())
                .build();
    }

    private FeeInstallmentDto mapInstallmentToDto(FeeInstallment inst) {
        return FeeInstallmentDto.builder()
                .id(inst.getId())
                .studentFeeId(inst.getStudentFee().getId())
                .installmentNumber(inst.getInstallmentNumber())
                .dueDate(inst.getDueDate())
                .amount(inst.getAmount())
                .paidAmount(inst.getPaidAmount())
                .balance(inst.getBalance())
                .status(inst.getStatus())
                .build();
    }

    private PaymentDto mapPaymentToDto(Payment p) {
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
}
