package com.rbg.institute.dto.student;

import com.rbg.institute.enums.StudentStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentStatusUpdateRequest {

    @NotNull(message = "Status is required")
    private StudentStatus status;
}
