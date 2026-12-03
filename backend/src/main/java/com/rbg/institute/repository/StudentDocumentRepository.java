package com.rbg.institute.repository;

import com.rbg.institute.entity.StudentDocument;
import com.rbg.institute.enums.DocumentType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentDocumentRepository extends JpaRepository<StudentDocument, Long> {
    List<StudentDocument> findByStudentId(Long studentId);
    List<StudentDocument> findByStudentIdOrderByUploadedAtDesc(Long studentId);
    List<StudentDocument> findByStudentIdAndStatusOrderByUploadedAtDesc(Long studentId, String status);
    List<StudentDocument> findByStudentIdAndDocumentTypeOrderByVersionDesc(Long studentId, DocumentType documentType);
    long countByStudentId(Long studentId);
}
