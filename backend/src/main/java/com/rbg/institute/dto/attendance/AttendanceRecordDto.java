package com.rbg.institute.dto.attendance;

import com.rbg.institute.enums.AttendanceStatus;
import com.rbg.institute.enums.ProgramType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceRecordDto {
    private Long id;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private LocalDate attendanceDate;
    private ProgramType programType;
    private AttendanceStatus status;
    private String remarks;
}
