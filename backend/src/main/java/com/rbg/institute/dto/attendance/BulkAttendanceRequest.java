package com.rbg.institute.dto.attendance;

import com.rbg.institute.enums.ProgramType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkAttendanceRequest {

    @NotNull(message = "Attendance date is required")
    private LocalDate attendanceDate;

    @NotNull(message = "Program type is required")
    private ProgramType programType;

    // Required for MAIN_COURSE, optional/null for JOB_GUARANTEE
    private Long batchId;

    @NotEmpty(message = "At least one attendance record is required")
    @Valid
    private List<AttendanceItemRequest> records;
}
