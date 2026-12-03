package com.rbg.institute.service;

import com.rbg.institute.dto.document.DocumentDto;
import com.rbg.institute.enums.DocumentType;
import com.rbg.institute.security.CustomUserDetails;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface DocumentService {
    DocumentDto uploadDocument(Long studentId, MultipartFile file, DocumentType documentType, String documentTitle, CustomUserDetails currentUser);
    List<DocumentDto> getStudentDocuments(Long studentId, CustomUserDetails currentUser);
    Resource downloadDocument(Long studentId, Long documentId, CustomUserDetails currentUser);
    DocumentDto getDocumentMetadata(Long studentId, Long documentId, CustomUserDetails currentUser);
    void deleteDocument(Long studentId, Long documentId, CustomUserDetails currentUser);
}
