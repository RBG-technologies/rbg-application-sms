package com.rbg.institute.dto.material;

import com.rbg.institute.enums.MaterialType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialViewSessionDto {
    private Long materialId;
    private String title;
    private MaterialType materialType;
    private String mimeType;
    private String viewerMode; // PDF | IMAGE | VIDEO | OFFICE_PREVIEW
    private String streamToken;
    private String streamPath;
    private Long expiresInSeconds;
    private Boolean allowDownload;
}

