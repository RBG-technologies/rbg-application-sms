package com.rbg.institute.dto.student;

import com.rbg.institute.enums.ExperienceType;
import com.rbg.institute.enums.Gender;
import com.rbg.institute.enums.StudentStatus;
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
public class StudentDto {
    private Long id;
    private String studentCode;
    private String fullName;
    private String phone;
    private String email;
    private LocalDate dateOfBirth;
    private Gender gender;
    private String address;
    private String emergencyContact;
    private String qualification;
    private String stream;
    private Integer passedOutYear;
    private String collegeName;
    private ExperienceType experienceType;
    private Boolean jobGuarantee;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private Long courseId;
    private String courseName;
    private BigDecimal courseFee;
    private StudentStatus status;
    private String photoPath;
    private Boolean portalAccountCreated;
    private String portalUsername;
    private String generatedPassword;
    private Boolean mustChangePassword;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
