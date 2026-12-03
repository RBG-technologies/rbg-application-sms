package com.rbg.institute.repository;

import com.rbg.institute.entity.Course;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    Optional<Course> findByCourseName(String courseName);

    boolean existsByCourseName(String courseName);

    boolean existsByCourseNameIgnoreCase(String courseName);

    boolean existsByCourseNameIgnoreCaseAndIdNot(String courseName, Long id);

    List<Course> findByActiveTrue();

    List<Course> findByActiveTrueOrderByCourseNameAsc();

    long countByActiveTrue();

    @Query("SELECT c FROM Course c WHERE " +
            "(:search IS NULL OR :search = '' OR LOWER(c.courseName) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(c.description) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "AND (:active IS NULL OR c.active = :active)")
    Page<Course> searchCourses(@Param("search") String search, @Param("active") Boolean active, Pageable pageable);
}
