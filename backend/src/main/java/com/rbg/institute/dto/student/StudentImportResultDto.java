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
public class StudentImportResultDto {
    private int totalAttempted;
    private int successfullyImported;
    private int skippedCount;
    private List<String> generatedStudentCodes;
    private List<String> errorMessages;
}
