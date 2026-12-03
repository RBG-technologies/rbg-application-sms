package com.rbg.institute.service.impl;

import com.rbg.institute.dto.course.CourseDto;
import com.rbg.institute.dto.course.CreateCourseRequest;
import com.rbg.institute.dto.course.UpdateCourseRequest;
import com.rbg.institute.entity.Course;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.CourseService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<CourseDto> getCourses(String search, Boolean active, Pageable pageable) {
        return courseRepository.searchCourses(search, active, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "courses", key = "'active'")
    public List<CourseDto> getActiveCourses() {
        return courseRepository.findByActiveTrueOrderByCourseNameAsc().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "courses", key = "#id")
    public CourseDto getCourseById(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        return mapToDto(course);
    }

    @Override
    @Transactional
    @CacheEvict(value = "courses", allEntries = true)
    public CourseDto createCourse(CreateCourseRequest request, Long currentUserId, String ipAddress) {
        String trimmedName = request.getCourseName().trim();
        if (courseRepository.existsByCourseNameIgnoreCase(trimmedName)) {
            throw new ConflictException("Course with name '" + trimmedName + "' already exists");
        }

        Course course = new Course();
        course.setCourseName(trimmedName);
        course.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        course.setDuration(request.getDuration().trim());
        course.setFee(request.getFee());
        course.setActive(request.getActive() != null ? request.getActive() : true);
        course.setCreatedBy(currentUserId);
        course.setUpdatedBy(currentUserId);

        Course saved = courseRepository.save(course);

        auditService.logEvent(
                currentUserId,
                "COURSE_CREATED",
                "Course",
                saved.getId().toString(),
                null,
                "Created course: " + saved.getCourseName(),
                ipAddress
        );

        return mapToDto(saved);
    }

    @Override
    @Transactional
    @CacheEvict(value = "courses", allEntries = true)
    public CourseDto updateCourse(Long id, UpdateCourseRequest request, Long currentUserId, String ipAddress) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));

        String trimmedName = request.getCourseName().trim();
        if (courseRepository.existsByCourseNameIgnoreCaseAndIdNot(trimmedName, id)) {
            throw new ConflictException("Course with name '" + trimmedName + "' already exists");
        }

        String oldValues = String.format("name=%s, fee=%s, duration=%s", course.getCourseName(), course.getFee(), course.getDuration());

        course.setCourseName(trimmedName);
        course.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        course.setDuration(request.getDuration().trim());
        course.setFee(request.getFee());
        course.setUpdatedBy(currentUserId);

        Course updated = courseRepository.save(course);

        String newValues = String.format("name=%s, fee=%s, duration=%s", updated.getCourseName(), updated.getFee(), updated.getDuration());

        auditService.logEvent(
                currentUserId,
                "COURSE_UPDATED",
                "Course",
                updated.getId().toString(),
                oldValues,
                newValues,
                ipAddress
        );

        return mapToDto(updated);
    }

    @Override
    @Transactional
    @CacheEvict(value = "courses", allEntries = true)
    public CourseDto updateCourseStatus(Long id, Boolean active, Long currentUserId, String ipAddress) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));

        boolean oldStatus = course.getActive();
        course.setActive(active);
        course.setUpdatedBy(currentUserId);

        Course updated = courseRepository.save(course);

        auditService.logEvent(
                currentUserId,
                active ? "COURSE_ACTIVATED" : "COURSE_DEACTIVATED",
                "Course",
                updated.getId().toString(),
                "active=" + oldStatus,
                "active=" + active,
                ipAddress
        );

        return mapToDto(updated);
    }

    private CourseDto mapToDto(Course course) {
        long totalBatches = batchRepository.countByCourseId(course.getId());
        long activeBatches = batchRepository.countByCourseIdAndStatus(course.getId(), BatchStatus.ACTIVE);

        return CourseDto.builder()
                .id(course.getId())
                .courseName(course.getCourseName())
                .description(course.getDescription())
                .duration(course.getDuration())
                .fee(course.getFee())
                .active(course.getActive())
                .totalBatches(totalBatches)
                .activeBatches(activeBatches)
                .createdAt(course.getCreatedAt())
                .updatedAt(course.getUpdatedAt())
                .build();
    }
}
