package com.rbg.institute.dto.fee;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoidPaymentRequest {

    @NotBlank(message = "Reason for voiding payment is required")
    private String reason;
}
