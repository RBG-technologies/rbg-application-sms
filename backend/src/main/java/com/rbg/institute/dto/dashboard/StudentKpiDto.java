package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentKpiDto {
    private long totalStudents;
    private long activeStudents;
    private long inactiveStudents;
    private long completedStudents;
    private long droppedStudents;
    private long placedStudents;
}
