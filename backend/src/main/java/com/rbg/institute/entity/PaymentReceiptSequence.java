package com.rbg.institute.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "payment_receipt_sequences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentReceiptSequence {

    @Id
    private Integer id;

    @Column(name = "current_val", nullable = false)
    private Long currentVal;
}
