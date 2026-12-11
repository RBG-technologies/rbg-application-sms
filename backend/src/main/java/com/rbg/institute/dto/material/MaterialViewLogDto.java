package com.rbg.institute.dto.material;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialViewLogDto {
    private Long id;
    private Long materialId;
    private String materialTitle;
    private Long userId;
    private String username;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private LocalDateTime viewedAt;
    private Boolean completed;
    private String accessSource;
    private String ipAddress;
}

