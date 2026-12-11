package com.rbg.institute.service;

import com.rbg.institute.dto.material.*;
import com.rbg.institute.entity.MaterialFileContent;
import com.rbg.institute.enums.MaterialType;
import com.rbg.institute.security.CustomUserDetails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

public interface CourseMaterialService {

    List<MaterialCategoryDto> getCategories();

    MaterialCategoryDto createCategory(CreateMaterialCategoryRequest request, CustomUserDetails userDetails);

    List<CourseMaterialDto> uploadMaterials(
            List<MultipartFile> files,
            String title,
            String description,
            Long categoryId,
            Long courseId,
            Long batchId,
            String subject,
            String topic,
            Boolean isPublished,
            Boolean isEnabled,
            LocalDateTime availableFrom,
            LocalDateTime availableUntil,
            List<Long> assignBatchIds,
            List<Long> assignStudentIds,
            CustomUserDetails userDetails
    );

    CourseMaterialDto updateMaterial(Long materialId, UpdateMaterialRequest request, CustomUserDetails userDetails);

    CourseMaterialDto replaceMaterialFile(Long materialId, MultipartFile file, CustomUserDetails userDetails);

    CourseMaterialDto togglePublish(Long materialId, boolean published, CustomUserDetails userDetails);

    CourseMaterialDto toggleEnabled(Long materialId, boolean enabled, CustomUserDetails userDetails);

    void deleteMaterial(Long materialId, CustomUserDetails userDetails);

    Page<CourseMaterialDto> searchAdminMaterials(
            String search,
            Long courseId,
            Long batchId,
            Long categoryId,
            MaterialType materialType,
            Boolean published,
            String subject,
            Pageable pageable
    );

    List<MaterialAccessRuleDto> getAccessRules(Long materialId);

    List<MaterialAccessRuleDto> assignAccess(Long materialId, MaterialAccessAssignmentRequest request, CustomUserDetails userDetails);

    void revokeAccessRule(Long ruleId, CustomUserDetails userDetails);

    Page<MaterialViewLogDto> getAccessLogs(Long materialId, Pageable pageable);

    MaterialFileContent getAdminDownloadContent(Long materialId, CustomUserDetails userDetails);

    // Student View-Only Endpoints
    Page<CourseMaterialDto> getStudentMaterials(
            CustomUserDetails userDetails,
            String search,
            Long categoryId,
            MaterialType materialType,
            String subject,
            boolean bookmarkedOnly,
            Pageable pageable
    );

    default Page<CourseMaterialDto> getStudentMaterials(
            CustomUserDetails userDetails,
            String search,
            Long categoryId,
            MaterialType materialType,
            String subject,
            boolean bookmarkedOnly,
            Pageable pageable,
            Long previewStudentId
    ) {
        return getStudentMaterials(userDetails, search, categoryId, materialType, subject, bookmarkedOnly, pageable);
    }

    List<CourseMaterialDto> getRecentlyViewedMaterials(CustomUserDetails userDetails, int limit);

    default List<CourseMaterialDto> getRecentlyViewedMaterials(CustomUserDetails userDetails, int limit, Long previewStudentId) {
        return getRecentlyViewedMaterials(userDetails, limit);
    }

    void setBookmark(Long materialId, boolean bookmarked, CustomUserDetails userDetails);

    MaterialViewSessionDto createViewSession(Long materialId, CustomUserDetails userDetails, String ipAddress);

    MaterialFileContent getAuthorizedStreamContent(Long materialId, String streamToken, CustomUserDetails userDetails);

    MaterialDocumentPreviewDto getOfficePreview(Long materialId, String streamToken, CustomUserDetails userDetails);
}

