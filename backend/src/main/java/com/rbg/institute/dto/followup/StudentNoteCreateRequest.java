package com.rbg.institute.dto.followup;

import com.rbg.institute.enums.NoteType;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class StudentNoteCreateRequest {
    @NotBlank(message = "Note content cannot be blank")
    private String note;
    private NoteType noteType = NoteType.GENERAL;
}
