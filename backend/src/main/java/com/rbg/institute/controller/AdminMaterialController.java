package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.material.*;
import com.rbg.institute.entity.MaterialFileContent;
import com.rbg.institute.enums.MaterialType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.CourseMaterialService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/admin/materials")
@PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
@RequiredArgsConstructor
public class AdminMaterialController {

    private final CourseMaterialService materialService;

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<MaterialCategoryDto>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.success(materialService.getCategories()));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<MaterialCategoryDto>> createCategory(
            @Valid @RequestBody CreateMaterialCategoryRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        MaterialCategoryDto created = materialService.createCategory(request, userDetails);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Material category created.", created));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<CourseMaterialDto>>> listMaterials(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) MaterialType materialType,
            @RequestParam(required = false) Boolean published,
            @RequestParam(required = false) String subject,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.success(
                materialService.searchAdminMaterials(search, courseId, batchId, categoryId, materialType, published, subject, pageable)
        ));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<List<CourseMaterialDto>>> uploadMaterials(
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "categoryId", required = false) Long categoryId,
            @RequestParam("courseId") Long courseId,
            @RequestParam(value = "batchId", required = false) Long batchId,
            @RequestParam(value = "subject", required = false) String subject,
            @RequestParam(value = "topic", required = false) String topic,
            @RequestParam(value = "isPublished", defaultValue = "true") Boolean isPublished,
            @RequestParam(value = "isEnabled", defaultValue = "true") Boolean isEnabled,
            @RequestParam(value = "availableFrom", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime availableFrom,
            @RequestParam(value = "availableUntil", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime availableUntil,
            @RequestParam(value = "assignBatchIds", required = false) List<Long> assignBatchIds,
            @RequestParam(value = "assignStudentIds", required = false) List<Long> assignStudentIds,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<CourseMaterialDto> result = materialService.uploadMaterials(
                files, title, description, categoryId, courseId, batchId, subject, topic,
                isPublished, isEnabled, availableFrom, availableUntil, assignBatchIds, assignStudentIds, userDetails
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Uploaded " + result.size() + " material(s) successfully.", result));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CourseMaterialDto>> updateMaterial(
            @PathVariable Long id,
            @Valid @RequestBody UpdateMaterialRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Material updated successfully.",
                materialService.updateMaterial(id, request, userDetails)));
    }

    @PostMapping(value = "/{id}/replace", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<CourseMaterialDto>> replaceFile(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Material file replaced successfully.",
                materialService.replaceMaterialFile(id, file, userDetails)));
    }

    @PatchMapping("/{id}/publish")
    public ResponseEntity<ApiResponse<CourseMaterialDto>> togglePublish(
            @PathVariable Long id,
            @RequestParam boolean published,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                published ? "Material published." : "Material moved to draft.",
                materialService.togglePublish(id, published, userDetails)
        ));
    }

    @PatchMapping("/{id}/enable")
    public ResponseEntity<ApiResponse<CourseMaterialDto>> toggleEnabled(
            @PathVariable Long id,
            @RequestParam boolean enabled,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                enabled ? "Material access enabled." : "Material access disabled.",
                materialService.toggleEnabled(id, enabled, userDetails)
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteMaterial(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        materialService.deleteMaterial(id, userDetails);
        return ResponseEntity.ok(ApiResponse.success("Material deleted successfully.", null));
    }

    @GetMapping("/{id}/access")
    public ResponseEntity<ApiResponse<List<MaterialAccessRuleDto>>> getAccessRules(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(materialService.getAccessRules(id)));
    }

    @PostMapping("/{id}/access")
    public ResponseEntity<ApiResponse<List<MaterialAccessRuleDto>>> assignAccess(
            @PathVariable Long id,
            @RequestBody MaterialAccessAssignmentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Access permissions updated.",
                materialService.assignAccess(id, request, userDetails)));
    }

    @DeleteMapping("/access-rules/{ruleId}")
    public ResponseEntity<ApiResponse<Void>> revokeAccessRule(
            @PathVariable Long ruleId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        materialService.revokeAccessRule(ruleId, userDetails);
        return ResponseEntity.ok(ApiResponse.success("Access rule revoked.", null));
    }

    @GetMapping("/access-logs")
    public ResponseEntity<ApiResponse<Page<MaterialViewLogDto>>> getAccessLogs(
            @RequestParam(required = false) Long materialId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                materialService.getAccessLogs(materialId, PageRequest.of(page, size))
        ));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadOriginal(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        MaterialFileContent content = materialService.getAdminDownloadContent(id, userDetails);
        String safeName = content.getFileName().replaceAll("[\"\r\n]", "");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(content.getMimeType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + safeName + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "no-store, no-cache, must-revalidate, private")
                .header("X-Content-Type-Options", "nosniff")
                .body(content.getFileData());
    }
}

