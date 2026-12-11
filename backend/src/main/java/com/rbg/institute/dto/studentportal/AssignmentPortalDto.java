package com.rbg.institute.dto.studentportal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssignmentPortalDto {
    private Long id;
    private String assignmentName;
    private String description;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private LocalDate assignedDate;
    private LocalDate dueDate;
    private BigDecimal maxMarks;
    private Boolean allowSubmission;
    private Boolean isPublished;

    // Student-specific submission state
    private Long submissionId;
    private String submissionStatus; // PENDING | SUBMITTED | EVALUATED | LATE
    private LocalDateTime submissionDate;
    private String submissionText;
    private String submissionUrl;
    private BigDecimal marks;
    private String feedback;

    // Staff stats
    private Integer totalSubmissions;
}

