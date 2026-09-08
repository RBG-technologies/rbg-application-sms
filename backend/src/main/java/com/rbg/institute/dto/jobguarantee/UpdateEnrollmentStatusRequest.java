package com.rbg.institute.dto.jobguarantee;

import com.rbg.institute.enums.JobGuaranteeStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateEnrollmentStatusRequest {

    @NotNull(message = "Status is required")
    private JobGuaranteeStatus status;

    private LocalDate endDate;

    private String remarks;
}
