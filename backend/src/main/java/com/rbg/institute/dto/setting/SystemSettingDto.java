package com.rbg.institute.dto.setting;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SystemSettingDto {
    private Long id;
    private String settingKey;
    private String settingValue;
    private String description;
    private String category;
    private String dataType;
    private Boolean isEditable;
    private LocalDateTime updatedAt;
    private Long updatedBy;
    private String updatedByUsername;
}
