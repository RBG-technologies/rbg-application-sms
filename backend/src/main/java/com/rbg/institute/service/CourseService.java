package com.rbg.institute.service;

import com.rbg.institute.dto.course.CourseDto;
import com.rbg.institute.dto.course.CreateCourseRequest;
import com.rbg.institute.dto.course.UpdateCourseRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface CourseService {

    Page<CourseDto> getCourses(String search, Boolean active, Pageable pageable);

    List<CourseDto> getActiveCourses();

    CourseDto getCourseById(Long id);

    CourseDto createCourse(CreateCourseRequest request, Long currentUserId, String ipAddress);

    CourseDto updateCourse(Long id, UpdateCourseRequest request, Long currentUserId, String ipAddress);

    CourseDto updateCourseStatus(Long id, Boolean active, Long currentUserId, String ipAddress);
}
