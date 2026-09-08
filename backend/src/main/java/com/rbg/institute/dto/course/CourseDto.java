package com.rbg.institute.dto.course;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseDto {
    private Long id;
    private String courseName;
    private String description;
    private String duration;
    private BigDecimal fee;
    private Boolean active;
    private Long totalBatches;
    private Long activeBatches;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
