package com.rbg.institute.repository;

import com.rbg.institute.entity.FeeInstallment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeeInstallmentRepository extends JpaRepository<FeeInstallment, Long> {

    List<FeeInstallment> findByStudentFeeIdOrderByInstallmentNumberAsc(Long studentFeeId);

    void deleteByStudentFeeId(Long studentFeeId);
}
