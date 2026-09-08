package com.rbg.institute.service.impl;

import com.rbg.institute.dto.fee.BatchFinancialSummaryDto;
import com.rbg.institute.dto.fee.CourseFinancialSummaryDto;
import com.rbg.institute.dto.fee.JobGuaranteeFinancialSummaryDto;
import com.rbg.institute.dto.fee.SystemFeeDashboardDto;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.StudentFee;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.StudentFeeRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.service.FinancialSummaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FinancialSummaryServiceImpl implements FinancialSummaryService {

    private final StudentFeeRepository studentFeeRepository;
    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final CourseRepository courseRepository;

    @Override
    @Transactional(readOnly = true)
    public BatchFinancialSummaryDto getBatchFinancialSummary(Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + batchId));

        List<Student> batchStudents = studentRepository.findByBatchId(batchId);
        List<StudentFee> batchFees = studentFeeRepository.findByBatchId(batchId);

        BigDecimal totalFees = BigDecimal.ZERO;
        BigDecimal totalCollected = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;

        for (StudentFee sf : batchFees) {
            totalFees = totalFees.add(sf.getFinalAmount());
            totalCollected = totalCollected.add(sf.getPaidAmount());
            totalOutstanding = totalOutstanding.add(sf.getBalanceAmount());
        }

        // Aggregate by student to determine student-level payment state
        Map<Long, List<StudentFee>> feesByStudent = batchFees.stream()
                .collect(Collectors.groupingBy(sf -> sf.getStudent().getId()));

        int paidCount = 0;
        int partialCount = 0;
        int unpaidCount = 0;
        int overdueCount = 0;

        for (Student s : batchStudents) {
            List<StudentFee> sFees = feesByStudent.get(s.getId());
            if (sFees == null || sFees.isEmpty()) {
                unpaidCount++;
                continue;
            }

            BigDecimal sTotal = sFees.stream().map(StudentFee::getFinalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal sPaid = sFees.stream().map(StudentFee::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal sBalance = sFees.stream().map(StudentFee::getBalanceAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

            if (sTotal.compareTo(BigDecimal.ZERO) > 0 && sBalance.compareTo(BigDecimal.ZERO) == 0) {
                paidCount++;
            } else if (sPaid.compareTo(BigDecimal.ZERO) > 0) {
                partialCount++;
            } else {
                unpaidCount++;
            }

            if (sFees.stream().anyMatch(f -> f.getStatus() == FeeStatus.OVERDUE)) {
                overdueCount++;
            }
        }

        return BatchFinancialSummaryDto.builder()
                .batchId(batch.getId())
                .batchName(batch.getBatchName())
                .courseId(batch.getCourse() != null ? batch.getCourse().getId() : null)
                .courseName(batch.getCourse() != null ? batch.getCourse().getCourseName() : "-")
                .totalStudents(batchStudents.size())
                .totalFees(totalFees)
                .totalCollected(totalCollected)
                .totalOutstanding(totalOutstanding)
                .fullyPaidStudents(paidCount)
                .partiallyPaidStudents(partialCount)
                .unpaidStudents(unpaidCount)
                .overdueStudents(overdueCount)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public CourseFinancialSummaryDto getCourseFinancialSummary(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        List<StudentFee> courseFees = studentFeeRepository.findByCourseId(courseId);

        BigDecimal totalFees = BigDecimal.ZERO;
        BigDecimal totalCollected = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;

        for (StudentFee sf : courseFees) {
            totalFees = totalFees.add(sf.getFinalAmount());
            totalCollected = totalCollected.add(sf.getPaidAmount());
            totalOutstanding = totalOutstanding.add(sf.getBalanceAmount());
        }

        long distinctStudents = courseFees.stream().map(sf -> sf.getStudent().getId()).distinct().count();

        return CourseFinancialSummaryDto.builder()
                .courseId(course.getId())
                .courseName(course.getCourseName())
                .totalStudents((int) distinctStudents)
                .totalFees(totalFees)
                .totalCollected(totalCollected)
                .totalOutstanding(totalOutstanding)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public JobGuaranteeFinancialSummaryDto getJobGuaranteeFinancialSummary() {
        List<StudentFee> jgFees = studentFeeRepository.findAllJobGuaranteeFees();

        BigDecimal totalFees = BigDecimal.ZERO;
        BigDecimal totalCollected = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;

        for (StudentFee sf : jgFees) {
            totalFees = totalFees.add(sf.getFinalAmount());
            totalCollected = totalCollected.add(sf.getPaidAmount());
            totalOutstanding = totalOutstanding.add(sf.getBalanceAmount());
        }

        int paidCount = 0;
        int partialCount = 0;
        int unpaidCount = 0;

        for (StudentFee sf : jgFees) {
            if (sf.getBalanceAmount().compareTo(BigDecimal.ZERO) == 0 && sf.getFinalAmount().compareTo(BigDecimal.ZERO) > 0) {
                paidCount++;
            } else if (sf.getPaidAmount().compareTo(BigDecimal.ZERO) > 0) {
                partialCount++;
            } else {
                unpaidCount++;
            }
        }

        return JobGuaranteeFinancialSummaryDto.builder()
                .enrolledStudents(jgFees.size())
                .totalFees(totalFees)
                .totalCollected(totalCollected)
                .totalOutstanding(totalOutstanding)
                .fullyPaidStudents(paidCount)
                .partiallyPaidStudents(partialCount)
                .unpaidStudents(unpaidCount)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public SystemFeeDashboardDto getSystemFeeDashboard() {
        BigDecimal totalFees = studentFeeRepository.getTotalSystemFees();
        BigDecimal totalCollected = studentFeeRepository.getTotalSystemCollected();
        BigDecimal totalOutstanding = studentFeeRepository.getTotalSystemOutstanding();
        BigDecimal totalOverdue = studentFeeRepository.getTotalSystemOverdue();

        return SystemFeeDashboardDto.builder()
                .totalFees(totalFees != null ? totalFees : BigDecimal.ZERO)
                .totalCollected(totalCollected != null ? totalCollected : BigDecimal.ZERO)
                .totalOutstanding(totalOutstanding != null ? totalOutstanding : BigDecimal.ZERO)
                .totalOverdue(totalOverdue != null ? totalOverdue : BigDecimal.ZERO)
                .build();
    }
}
