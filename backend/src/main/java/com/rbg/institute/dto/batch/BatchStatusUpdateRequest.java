package com.rbg.institute.dto.batch;

import com.rbg.institute.enums.BatchStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchStatusUpdateRequest {

    @NotNull(message = "Status is required")
    private BatchStatus status;
}
