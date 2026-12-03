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
public class StudentImportPreviewDto {
    private int totalRows;
    private int validRows;
    private int invalidRows;
    private int duplicateRows;
    private List<ImportRowPreviewDto> rows;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ImportRowPreviewDto {
        private int rowNumber;
        private String fullName;
        private String phone;
        private String email;
        private String courseName;
        private Integer batchNumber;
        private String qualification;
        private String experienceType;
        private Boolean jobGuarantee;
        private boolean isValid;
        private boolean isDuplicate;
        private List<String> errors;
    }
}
