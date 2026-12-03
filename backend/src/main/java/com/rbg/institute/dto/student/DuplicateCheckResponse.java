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
public class DuplicateCheckResponse {
    private boolean duplicateFound;
    private List<DuplicateMatchDto> matches;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DuplicateMatchDto {
        private Long id;
        private String studentCode;
        private String fullName;
        private String phone;
        private String email;
        private Integer batchNumber;
        private String matchField; // PHONE, EMAIL, BOTH
    }
}
