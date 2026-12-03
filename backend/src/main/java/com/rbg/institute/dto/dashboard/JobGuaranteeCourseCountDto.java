package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobGuaranteeCourseCountDto {
    private String courseName;
    private long studentCount;
}
