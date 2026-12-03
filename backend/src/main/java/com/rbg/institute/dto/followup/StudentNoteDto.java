package com.rbg.institute.dto.followup;

import com.rbg.institute.enums.NoteType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentNoteDto {
    private Long id;
    private Long studentId;
    private String note;
    private NoteType noteType;
    private Long createdById;
    private String createdByName;
    private LocalDateTime createdAt;
}
