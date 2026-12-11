package com.rbg.institute.repository;

import com.rbg.institute.entity.MaterialCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MaterialCategoryRepository extends JpaRepository<MaterialCategory, Long> {
    List<MaterialCategory> findByIsActiveTrueOrderByNameAsc();
    Optional<MaterialCategory> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
}

