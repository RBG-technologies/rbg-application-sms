package com.rbg.institute.repository;

import com.rbg.institute.entity.PaymentReceiptSequence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PaymentReceiptSequenceRepository extends JpaRepository<PaymentReceiptSequence, Integer> {

    @Modifying
    @Query(value = "UPDATE payment_receipt_sequences SET current_val = current_val + 1 WHERE id = 1", nativeQuery = true)
    int incrementSequence();

    @Query(value = "SELECT current_val FROM payment_receipt_sequences WHERE id = 1", nativeQuery = true)
    Optional<Long> getCurrentVal();
}
