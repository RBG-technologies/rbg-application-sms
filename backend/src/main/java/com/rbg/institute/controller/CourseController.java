package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.batch.BatchDto;
import com.rbg.institute.dto.course.CourseDto;
import com.rbg.institute.dto.course.CreateCourseRequest;
import com.rbg.institute.dto.course.UpdateCourseRequest;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.BatchService;
import com.rbg.institute.service.CourseService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;
    private final BatchService batchService;

    @GetMapping
    @PreAuthorize("hasAuthority('COURSE_VIEW')")
    public ResponseEntity<ApiResponse<Page<CourseDto>>> getCourses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "courseName") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<CourseDto> courses = courseService.getCourses(search, active, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(ApiResponse.success(courses));
    }

    @GetMapping("/active")
    @PreAuthorize("hasAuthority('COURSE_VIEW')")
    public ResponseEntity<ApiResponse<List<CourseDto>>> getActiveCourses() {
        List<CourseDto> activeCourses = courseService.getActiveCourses();
        return ResponseEntity.ok(ApiResponse.success(activeCourses));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('COURSE_VIEW')")
    public ResponseEntity<ApiResponse<CourseDto>> getCourseById(@PathVariable Long id) {
        CourseDto course = courseService.getCourseById(id);
        return ResponseEntity.ok(ApiResponse.success(course));
    }

    @GetMapping("/{id}/batches")
    @PreAuthorize("hasAuthority('COURSE_VIEW')")
    public ResponseEntity<ApiResponse<List<BatchDto>>> getBatchesByCourseId(@PathVariable Long id) {
        List<BatchDto> batches = batchService.getBatchesByCourseId(id);
        return ResponseEntity.ok(ApiResponse.success(batches));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('COURSE_CREATE')")
    public ResponseEntity<ApiResponse<CourseDto>> createCourse(
            @Valid @RequestBody CreateCourseRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        CourseDto created = courseService.createCourse(request, userDetails.getId(), ipAddress);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Course created successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('COURSE_UPDATE')")
    public ResponseEntity<ApiResponse<CourseDto>> updateCourse(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCourseRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        CourseDto updated = courseService.updateCourse(id, request, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success("Course updated successfully", updated));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('COURSE_UPDATE')")
    public ResponseEntity<ApiResponse<CourseDto>> updateCourseStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> statusMap,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        Boolean active = statusMap.get("active");
        if (active == null) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Status field 'active' is required"));
        }
        String ipAddress = servletRequest.getRemoteAddr();
        CourseDto updated = courseService.updateCourseStatus(id, active, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success(active ? "Course activated successfully" : "Course deactivated successfully", updated));
    }
}
