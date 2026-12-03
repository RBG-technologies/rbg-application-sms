package com.rbg.institute.dto.document;

import com.rbg.institute.enums.DocumentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentDto {
    private Long id;
    private Long studentId;
    private String studentName;
    private String studentCode;
    private DocumentType documentType;
    private String documentTitle;
    private String fileName;
    private Long fileSize;
    private String mimeType;
    private Integer version;
    private String status;
    private LocalDateTime uploadedAt;
    private Long uploadedBy;
    private String uploadedByName;
}
