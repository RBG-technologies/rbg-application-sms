package com.rbg.institute.dto.material;

import com.rbg.institute.enums.MaterialAccessScope;
import com.rbg.institute.enums.MaterialPermissionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialAccessRuleDto {
    private Long id;
    private Long materialId;
    private MaterialAccessScope accessScope;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private MaterialPermissionType permissionType;
    private Boolean isActive;
    private LocalDateTime availableFrom;
    private LocalDateTime availableUntil;
    private String notes;
    private LocalDateTime createdAt;
}

