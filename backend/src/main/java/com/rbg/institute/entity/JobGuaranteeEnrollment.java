package com.rbg.institute.entity;

import com.rbg.institute.enums.JobGuaranteeStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(
    name = "job_guarantee_enrollments",
    indexes = {
        @Index(name = "idx_jge_student_id", columnList = "student_id"),
        @Index(name = "idx_jge_status", columnList = "status")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class JobGuaranteeEnrollment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(name = "enrollment_date", nullable = false)
    private LocalDate enrollmentDate;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private JobGuaranteeStatus status = JobGuaranteeStatus.ACTIVE;

    @Column(name = "remarks", length = 255)
    private String remarks;
}
