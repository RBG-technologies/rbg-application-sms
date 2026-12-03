package com.rbg.institute.dto.document;

import com.rbg.institute.enums.DocumentType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DocumentUploadRequest {
    @NotNull(message = "Document type is required")
    private DocumentType documentType;
    private String documentTitle;
}
