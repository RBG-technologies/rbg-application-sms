package com.rbg.institute.dto.material;

import com.rbg.institute.enums.MaterialType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseMaterialDto {
    private Long id;
    private String title;
    private String description;
    private Long categoryId;
    private String categoryName;
    private String categoryColor;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private String subject;
    private String topic;
    private MaterialType materialType;
    private String fileName;
    private String mimeType;
    private Long fileSize;
    private Integer version;
    private Boolean isPublished;
    private Boolean isEnabled;
    private LocalDateTime availableFrom;
    private LocalDateTime availableUntil;
    private Long viewCount;
    private Long uniqueViewers;
    private String accessSummary;
    private Boolean isNew;
    private Boolean bookmarked;
    private Boolean completed;
    private LocalDateTime lastViewedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

