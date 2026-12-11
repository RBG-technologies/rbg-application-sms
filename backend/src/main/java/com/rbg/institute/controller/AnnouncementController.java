package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.notification.AnnouncementDto;
import com.rbg.institute.dto.notification.CreateAnnouncementRequest;
import com.rbg.institute.dto.notification.UpdateAnnouncementRequest;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.AnnouncementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/announcements")
@RequiredArgsConstructor
public class AnnouncementController {

    private final AnnouncementService announcementService;

    @GetMapping
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_VIEW')")
    public ResponseEntity<ApiResponse<Page<AnnouncementDto>>> getAnnouncements(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<AnnouncementDto> result = announcementService.getAnnouncements(pageable);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/active")
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_VIEW')")
    public ResponseEntity<ApiResponse<List<AnnouncementDto>>> getActiveAnnouncements(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<AnnouncementDto> result = announcementService.getActiveAnnouncementsForCurrentUser(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_VIEW')")
    public ResponseEntity<ApiResponse<AnnouncementDto>> getAnnouncementById(@PathVariable Long id) {
        AnnouncementDto result = announcementService.getAnnouncementById(id);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_CREATE')")
    public ResponseEntity<ApiResponse<AnnouncementDto>> createAnnouncement(
            @Valid @RequestBody CreateAnnouncementRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        AnnouncementDto result = announcementService.createAnnouncement(request, userDetails.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Announcement created successfully", result));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_CREATE')")
    public ResponseEntity<ApiResponse<AnnouncementDto>> updateAnnouncement(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAnnouncementRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        AnnouncementDto result = announcementService.updateAnnouncement(id, request, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Announcement updated successfully", result));
    }

    @PatchMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_CREATE')")
    public ResponseEntity<ApiResponse<AnnouncementDto>> publishAnnouncement(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        AnnouncementDto result = announcementService.publishAnnouncement(id, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Announcement published successfully", result));
    }

    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_CREATE')")
    public ResponseEntity<ApiResponse<AnnouncementDto>> deactivateAnnouncement(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        AnnouncementDto result = announcementService.deactivateAnnouncement(id, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Announcement deactivated successfully", result));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteAnnouncement(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        announcementService.deleteAnnouncement(id, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Announcement deleted successfully", null));
    }
}
