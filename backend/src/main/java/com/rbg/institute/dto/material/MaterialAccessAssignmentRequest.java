package com.rbg.institute.dto.material;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class MaterialAccessAssignmentRequest {
    private Boolean allCourse = false;
    private List<Long> batchIds;
    private List<Long> grantStudentIds;
    private List<Long> revokeStudentIds;
    private Boolean replaceExisting = true;
    private Boolean isActive = true;
    private LocalDateTime availableFrom;
    private LocalDateTime availableUntil;
    private String notes;
}

