package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.student.StudentImportPreviewDto;
import com.rbg.institute.dto.student.StudentImportResultDto;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.StudentImportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/students/import")
@RequiredArgsConstructor
public class StudentImportController {

    private final StudentImportService importService;

    @GetMapping("/template")
    @PreAuthorize("hasAnyAuthority('STUDENT_IMPORT', 'STUDENT_CREATE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<byte[]> downloadTemplate() {
        byte[] bytes = importService.generateImportTemplate();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"Student_Import_Template.xlsx\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('STUDENT_IMPORT', 'STUDENT_CREATE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<StudentImportPreviewDto>> previewImport(@RequestParam("file") MultipartFile file) {
        StudentImportPreviewDto preview = importService.previewImport(file);
        return ResponseEntity.ok(ApiResponse.success(preview));
    }

    @PostMapping(value = "/execute", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('STUDENT_IMPORT', 'STUDENT_CREATE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<StudentImportResultDto>> executeImport(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        StudentImportResultDto result = importService.executeImport(file, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Students imported successfully.", result));
    }
}
