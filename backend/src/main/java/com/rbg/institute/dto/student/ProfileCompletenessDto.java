package com.rbg.institute.dto.student;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileCompletenessDto {
    private Long studentId;
    private int score; // 0 to 100 percentage
    private List<String> completedFields;
    private List<String> missingFields;
    private String statusLevel; // EXCELLENT (>=90), GOOD (>=70), INCOMPLETE (<70)
}
