package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.document.DocumentDto;
import com.rbg.institute.enums.DocumentType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/students/{studentId}/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('DOCUMENT_UPLOAD', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_TRAINER', 'ROLE_COUNSELLOR', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<DocumentDto>> uploadDocument(
            @PathVariable Long studentId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("documentType") DocumentType documentType,
            @RequestParam(value = "documentTitle", required = false) String documentTitle,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        DocumentDto uploaded = documentService.uploadDocument(studentId, file, documentType, documentTitle, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Document uploaded successfully.", uploaded));
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('DOCUMENT_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_TRAINER', 'ROLE_COUNSELLOR', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<List<DocumentDto>>> getDocuments(
            @PathVariable Long studentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        List<DocumentDto> docs = documentService.getStudentDocuments(studentId, currentUser);
        return ResponseEntity.ok(ApiResponse.success(docs));
    }

    @GetMapping("/{documentId}")
    @PreAuthorize("hasAnyAuthority('DOCUMENT_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_TRAINER', 'ROLE_COUNSELLOR', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<DocumentDto>> getDocumentMetadata(
            @PathVariable Long studentId,
            @PathVariable Long documentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        DocumentDto doc = documentService.getDocumentMetadata(studentId, documentId, currentUser);
        return ResponseEntity.ok(ApiResponse.success(doc));
    }

    @GetMapping("/{documentId}/download")
    @PreAuthorize("hasAnyAuthority('DOCUMENT_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_TRAINER', 'ROLE_COUNSELLOR', 'ROLE_STUDENT')")
    public ResponseEntity<Resource> downloadDocument(
            @PathVariable Long studentId,
            @PathVariable Long documentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        DocumentDto meta = documentService.getDocumentMetadata(studentId, documentId, currentUser);
        Resource resource = documentService.downloadDocument(studentId, documentId, currentUser);

        String contentType = meta.getMimeType() != null ? meta.getMimeType() : "application/octet-stream";
        String contentDisposition = "attachment; filename=\"" + meta.getFileName().replaceAll("[\"\r\n]", "") + "\"";

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition)
                .body(resource);
    }

    @DeleteMapping("/{documentId}")
    @PreAuthorize("hasAnyAuthority('DOCUMENT_DELETE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
            @PathVariable Long studentId,
            @PathVariable Long documentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        documentService.deleteDocument(studentId, documentId, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Document archived successfully.", null));
    }
}
