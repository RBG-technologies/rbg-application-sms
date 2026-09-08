package com.rbg.institute.dto.student;

import com.rbg.institute.enums.ExperienceType;
import com.rbg.institute.enums.Gender;
import com.rbg.institute.enums.StudentStatus;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateStudentRequest {

    @NotBlank(message = "Full name is required")
    @Size(max = 100, message = "Full name cannot exceed 100 characters")
    private String fullName;

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[0-9+\\-\\s()]{7,20}$", message = "Please enter a valid phone number")
    private String phone;

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    @Size(max = 120, message = "Email cannot exceed 120 characters")
    private String email;

    @Past(message = "Date of birth must be in the past")
    private LocalDate dateOfBirth;

    @NotNull(message = "Gender is required")
    private Gender gender;

    private String address;

    @Pattern(regexp = "^$|^[0-9+\\-\\s()]{7,20}$", message = "Please enter a valid emergency contact phone number")
    private String emergencyContact;

    @NotBlank(message = "Qualification is required")
    @Size(max = 100, message = "Qualification cannot exceed 100 characters")
    private String qualification;

    @Size(max = 100, message = "Stream cannot exceed 100 characters")
    private String stream;

    @Min(value = 1980, message = "Passed out year must be after 1980")
    @Max(value = 2050, message = "Passed out year cannot exceed 2050")
    private Integer passedOutYear;

    @Size(max = 200, message = "College name cannot exceed 200 characters")
    private String collegeName;

    private ExperienceType experienceType;

    private Boolean jobGuarantee;

    private Long batchId;

    private StudentStatus status;

    private String photoPath;
}
