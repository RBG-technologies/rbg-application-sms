package com.rbg.institute.dto.followup;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FollowUpSummaryDto {
    private long total;
    private long pending;
    private long today;
    private long overdue;
    private long completed;
}
