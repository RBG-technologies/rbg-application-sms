package com.rbg.institute.repository;

import com.rbg.institute.entity.DescriptiveEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DescriptiveEvaluationRepository extends JpaRepository<DescriptiveEvaluation, Long> {

    Optional<DescriptiveEvaluation> findByAnswerId(Long answerId);
}
