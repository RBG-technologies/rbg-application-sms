package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyCollectionDto {
    private String monthName;
    private int year;
    private int month;
    private BigDecimal amount;
}
