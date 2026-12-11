package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.material.*;
import com.rbg.institute.enums.MaterialType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.CourseMaterialService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student/materials")
@PreAuthorize("hasAnyAuthority('MATERIAL_VIEW', 'ROLE_SUPER_ADMIN')")
@RequiredArgsConstructor
public class StudentMaterialController {

    private final CourseMaterialService materialService;

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<MaterialCategoryDto>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.success(materialService.getCategories()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<CourseMaterialDto>>> getMyMaterials(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) MaterialType materialType,
            @RequestParam(required = false) String subject,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(required = false) Long studentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                materialService.getStudentMaterials(
                        userDetails, search, categoryId, materialType, subject,
                        bookmarkedOnly, PageRequest.of(page, size), studentId
                )
        ));
    }

    @GetMapping("/recently-viewed")
    public ResponseEntity<ApiResponse<List<CourseMaterialDto>>> getRecentlyViewed(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(defaultValue = "6") int limit,
            @RequestParam(required = false) Long studentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                materialService.getRecentlyViewedMaterials(userDetails, Math.min(limit, 20), studentId)
        ));
    }

    @PostMapping("/{id}/bookmark")
    public ResponseEntity<ApiResponse<Void>> toggleBookmark(
            @PathVariable Long id,
            @RequestParam(defaultValue = "true") boolean bookmarked,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        materialService.setBookmark(id, bookmarked, userDetails);
        return ResponseEntity.ok(ApiResponse.success(bookmarked ? "Material bookmarked." : "Bookmark removed.", null));
    }

    @DeleteMapping("/{id}/bookmark")
    public ResponseEntity<ApiResponse<Void>> removeBookmark(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        materialService.setBookmark(id, false, userDetails);
        return ResponseEntity.ok(ApiResponse.success("Bookmark removed.", null));
    }

    @PostMapping("/{id}/view-session")
    public ResponseEntity<ApiResponse<MaterialViewSessionDto>> createViewSession(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest request
    ) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isBlank()) {
            ip = request.getRemoteAddr();
        }
        return ResponseEntity.ok(ApiResponse.success(materialService.createViewSession(id, userDetails, ip)));
    }

    @GetMapping("/{id}/office-preview")
    public ResponseEntity<ApiResponse<MaterialDocumentPreviewDto>> getOfficePreview(
            @PathVariable Long id,
            @RequestParam("vt") String streamToken,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                materialService.getOfficePreview(id, streamToken, userDetails)
        ));
    }
}

