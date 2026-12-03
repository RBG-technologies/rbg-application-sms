package com.rbg.institute.service;

import com.rbg.institute.dto.student.StudentImportPreviewDto;
import com.rbg.institute.dto.student.StudentImportResultDto;
import com.rbg.institute.security.CustomUserDetails;
import org.springframework.web.multipart.MultipartFile;

public interface StudentImportService {
    byte[] generateImportTemplate();
    StudentImportPreviewDto previewImport(MultipartFile file);
    StudentImportResultDto executeImport(MultipartFile file, CustomUserDetails currentUser);
}
