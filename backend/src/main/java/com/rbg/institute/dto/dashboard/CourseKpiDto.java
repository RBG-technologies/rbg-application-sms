package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseKpiDto {
    private long totalCourses;
    private long activeCourses;
    private long inactiveCourses;
    @Builder.Default
    private List<CourseStudentCountDto> courseDistribution = new ArrayList<>();
}
