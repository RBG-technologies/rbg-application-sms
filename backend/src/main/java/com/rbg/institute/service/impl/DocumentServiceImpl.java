package com.rbg.institute.service.impl;

import com.rbg.institute.dto.document.DocumentDto;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.StudentDocument;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.DocumentType;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.exception.UnauthorizedException;
import com.rbg.institute.repository.StudentDocumentRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.DocumentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentServiceImpl implements DocumentService {

    private static final long MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "jpg", "jpeg", "png", "docx", "doc");
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "application/pdf",
            "image/jpeg",
            "image/png",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/msword"
    );

    @Value("${app.upload.dir:./uploads}")
    private String uploadBaseDir;

    private final StudentDocumentRepository studentDocumentRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Override
    @Transactional
    public DocumentDto uploadDocument(Long studentId, MultipartFile file, DocumentType documentType, String documentTitle, CustomUserDetails currentUser) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File cannot be empty.");
        }

        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException("File size exceeds 5MB limit. Current size: " + (file.getSize() / 1024) + " KB");
        }

        String originalFilename = StringUtils.cleanPath(Objects.requireNonNull(file.getOriginalFilename()));
        if (originalFilename.contains("..") || originalFilename.contains("/") || originalFilename.contains("\\")) {
            throw new BadRequestException("Invalid filename with path traversal characters: " + originalFilename);
        }

        String fileExt = getFileExtension(originalFilename).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(fileExt)) {
            throw new BadRequestException("Unsupported file type: " + fileExt + ". Allowed: PDF, JPG, PNG, DOCX");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase())) {
            throw new BadRequestException("Unsupported or invalid MIME type: " + contentType + ". Allowed: PDF, JPEG, PNG, DOC, DOCX");
        }

        // Validate File Signature (Magic Bytes) to prevent extension spoofing
        validateFileMagicBytes(file, fileExt);

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        validateOwnershipOrStaff(student, currentUser);

        try {
            Path targetDirectory = Paths.get(uploadBaseDir, "documents", String.valueOf(studentId)).toAbsolutePath().normalize();
            Files.createDirectories(targetDirectory);

            String storedFileName = UUID.randomUUID() + "_" + originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path destinationFile = targetDirectory.resolve(storedFileName).normalize();

            Files.copy(file.getInputStream(), destinationFile, StandardCopyOption.REPLACE_EXISTING);

            // Determine version: check if document of this type exists for this student
            List<StudentDocument> existingDocs = studentDocumentRepository.findByStudentIdAndDocumentTypeOrderByVersionDesc(studentId, documentType);
            int nextVersion = 1;
            if (!existingDocs.isEmpty()) {
                nextVersion = existingDocs.get(0).getVersion() + 1;
                // Archive previous active documents of this type
                for (StudentDocument doc : existingDocs) {
                    if ("ACTIVE".equalsIgnoreCase(doc.getStatus())) {
                        doc.setStatus("ARCHIVED");
                        studentDocumentRepository.save(doc);
                    }
                }
            }

            StudentDocument newDoc = new StudentDocument();
            newDoc.setStudent(student);
            newDoc.setDocumentType(documentType);
            newDoc.setDocumentTitle(StringUtils.hasText(documentTitle) ? documentTitle.trim() : originalFilename);
            newDoc.setFileName(originalFilename);
            newDoc.setFilePath(destinationFile.toString());
            newDoc.setFileSize(file.getSize());
            newDoc.setMimeType(contentType != null ? contentType : "application/octet-stream");
            newDoc.setVersion(nextVersion);
            newDoc.setStatus("ACTIVE");
            newDoc.setUploadedBy(currentUser.getId());

            StudentDocument saved = studentDocumentRepository.save(newDoc);

            auditService.logEvent(
                    currentUser.getId(),
                    "DOCUMENT_UPLOAD",
                    "StudentDocument",
                    String.valueOf(saved.getId()),
                    String.format("Uploaded %s (v%d) for student %s (%s)", documentType, nextVersion, student.getFullName(), student.getStudentCode()),
                    null,
                    String.format("{\"fileName\":\"%s\",\"size\":%d,\"version\":%d}", originalFilename, file.getSize(), nextVersion),
                    null,
                    null,
                    "SUCCESS"
            );

            return mapToDto(saved);
        } catch (IOException e) {
            log.error("Failed to store uploaded file for student {}: {}", studentId, e.getMessage(), e);
            throw new RuntimeException("Could not store file: " + e.getMessage());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<DocumentDto> getStudentDocuments(Long studentId, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));
        validateOwnershipOrStaff(student, currentUser);

        return studentDocumentRepository.findByStudentIdOrderByUploadedAtDesc(studentId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Resource downloadDocument(Long studentId, Long documentId, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));
        validateOwnershipOrStaff(student, currentUser);

        StudentDocument doc = studentDocumentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with ID: " + documentId));

        if (!doc.getStudent().getId().equals(studentId)) {
            throw new BadRequestException("Document does not belong to student ID: " + studentId);
        }

        try {
            Path filePath = Paths.get(doc.getFilePath()).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not found on server or cannot be read: " + doc.getFileName());
            }

            return resource;
        } catch (MalformedURLException e) {
            throw new RuntimeException("Error resolving file path: " + e.getMessage());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentDto getDocumentMetadata(Long studentId, Long documentId, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));
        validateOwnershipOrStaff(student, currentUser);

        StudentDocument doc = studentDocumentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with ID: " + documentId));

        return mapToDto(doc);
    }

    @Override
    @Transactional
    public void deleteDocument(Long studentId, Long documentId, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));
        validateOwnershipOrStaff(student, currentUser);

        StudentDocument doc = studentDocumentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with ID: " + documentId));

        if (!doc.getStudent().getId().equals(studentId)) {
            throw new BadRequestException("Document does not belong to student ID: " + studentId);
        }

        doc.setStatus("DELETED");
        studentDocumentRepository.save(doc);

        auditService.logEvent(
                currentUser.getId(),
                "DOCUMENT_DELETE",
                "StudentDocument",
                String.valueOf(doc.getId()),
                String.format("Archived document %s (ID: %d) for student %s", doc.getDocumentTitle(), doc.getId(), student.getStudentCode()),
                null,
                null,
                null,
                null,
                "SUCCESS"
        );
    }

    private void validateOwnershipOrStaff(Student student, CustomUserDetails currentUser) {
        if (currentUser == null) {
            throw new UnauthorizedException("User is not authenticated");
        }
        boolean isStaff = currentUser.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPER_ADMIN") ||
                               a.getAuthority().equals("ROLE_ADMIN") ||
                               a.getAuthority().equals("ROLE_TRAINER") ||
                               a.getAuthority().equals("ROLE_COUNSELLOR") ||
                               a.getAuthority().equals("DOCUMENT_VIEW"));

        if (!isStaff) {
            if (student.getUser() == null || !student.getUser().getId().equals(currentUser.getId())) {
                throw new UnauthorizedException("You do not have permission to access documents for this student.");
            }
        }
    }

    private DocumentDto mapToDto(StudentDocument doc) {
        String uploaderName = "System";
        if (doc.getUploadedBy() != null) {
            uploaderName = userRepository.findById(doc.getUploadedBy())
                    .map(User::getFullName)
                    .orElse("User #" + doc.getUploadedBy());
        }

        return DocumentDto.builder()
                .id(doc.getId())
                .studentId(doc.getStudent().getId())
                .studentName(doc.getStudent().getFullName())
                .studentCode(doc.getStudent().getStudentCode())
                .documentType(doc.getDocumentType())
                .documentTitle(doc.getDocumentTitle() != null ? doc.getDocumentTitle() : doc.getFileName())
                .fileName(doc.getFileName())
                .fileSize(doc.getFileSize() != null ? doc.getFileSize() : 0L)
                .mimeType(doc.getMimeType() != null ? doc.getMimeType() : "application/octet-stream")
                .version(doc.getVersion() != null ? doc.getVersion() : 1)
                .status(doc.getStatus() != null ? doc.getStatus() : "ACTIVE")
                .uploadedAt(doc.getUploadedAt())
                .uploadedBy(doc.getUploadedBy())
                .uploadedByName(uploaderName)
                .build();
    }

    private void validateFileMagicBytes(MultipartFile file, String fileExt) {
        try {
            byte[] header = new byte[8];
            int bytesRead;
            try (var is = file.getInputStream()) {
                bytesRead = is.read(header);
            }

            if (bytesRead < 4) {
                throw new BadRequestException("Uploaded file is too small or header is unreadable.");
            }

            boolean valid = false;
            switch (fileExt.toLowerCase()) {
                case "pdf":
                    // PDF starts with '%PDF' (0x25, 0x50, 0x44, 0x46)
                    valid = header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44 && header[3] == 0x46;
                    break;
                case "png":
                    // PNG starts with 0x89, 0x50, 0x4E, 0x47 (0x89, 'P', 'N', 'G')
                    valid = (header[0] & 0xFF) == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47;
                    break;
                case "jpg":
                case "jpeg":
                    // JPEG starts with 0xFF, 0xD8, 0xFF
                    valid = (header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8 && (header[2] & 0xFF) == 0xFF;
                    break;
                case "docx":
                case "doc":
                    // ZIP / DOCX starts with PK.. (0x50, 0x4B, 0x03, 0x04) or OLECF (0xD0, 0xCF, 0x11, 0xE0)
                    valid = (header[0] == 0x50 && header[1] == 0x4B) || ((header[0] & 0xFF) == 0xD0 && (header[1] & 0xFF) == 0xCF);
                    break;
                default:
                    valid = false;
            }

            if (!valid) {
                throw new BadRequestException("File signature does not match declared extension ." + fileExt + ". File content may be corrupted or spoofed.");
            }
        } catch (IOException e) {
            throw new BadRequestException("Failed to verify file integrity: " + e.getMessage());
        }
    }

    private String getFileExtension(String filename) {
        if (filename == null) return "";
        int dotIndex = filename.lastIndexOf('.');
        return (dotIndex >= 0 && dotIndex < filename.length() - 1) ? filename.substring(dotIndex + 1) : "";
    }
}
