package com.rbg.institute.dto.student;

import lombok.Data;

@Data
public class DuplicateCheckRequest {
    private String phone;
    private String email;
    private Long excludeStudentId;
}
