package com.rbg.institute.entity;

import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.FeeType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "student_fees")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StudentFee extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Enumerated(EnumType.STRING)
    @Column(name = "fee_type", nullable = false, length = 30)
    private FeeType feeType = FeeType.COURSE_FEE;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id")
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    private Batch batch;

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "original_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal originalAmount = BigDecimal.ZERO;

    @Column(name = "discount_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "final_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal finalAmount = BigDecimal.ZERO;

    @Column(name = "paid_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Column(name = "balance_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal balanceAmount = BigDecimal.ZERO;

    // Legacy column mappings for backward-compatibility with V8
    @Column(name = "total_fee")
    private BigDecimal totalFee = BigDecimal.ZERO;

    @Column(name = "discount")
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "final_fee")
    private BigDecimal finalFee = BigDecimal.ZERO;

    @PrePersist
    @PreUpdate
    public void syncLegacyColumns() {
        if (this.totalFee == null || this.totalFee.compareTo(BigDecimal.ZERO) == 0) {
            this.totalFee = this.originalAmount;
        }
        if (this.discount == null || this.discount.compareTo(BigDecimal.ZERO) == 0) {
            this.discount = this.discountAmount;
        }
        if (this.finalFee == null || this.finalFee.compareTo(BigDecimal.ZERO) == 0) {
            this.finalFee = this.finalAmount;
        }
    }

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private FeeStatus status = FeeStatus.PENDING;

    @OneToMany(mappedBy = "studentFee", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("installmentNumber ASC")
    private List<FeeInstallment> installments = new ArrayList<>();

    @OneToMany(mappedBy = "studentFee", cascade = CascadeType.ALL)
    @OrderBy("paymentDate DESC, id DESC")
    private List<Payment> payments = new ArrayList<>();
}
