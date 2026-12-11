package com.rbg.institute.service.impl;

import com.rbg.institute.dto.material.*;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.security.MaterialAccessTokenService;
import com.rbg.institute.security.StudentIdentityResolver;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.CourseMaterialService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CourseMaterialServiceImpl implements CourseMaterialService {

    private final MaterialCategoryRepository categoryRepository;
    private final CourseMaterialRepository materialRepository;
    private final MaterialFileContentRepository fileContentRepository;
    private final MaterialAccessRepository accessRepository;
    private final MaterialViewLogRepository viewLogRepository;
    private final MaterialBookmarkRepository bookmarkRepository;
    private final MaterialLearningProgressRepository progressRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final MaterialSecurityValidator securityValidator;
    private final MaterialOfficePreviewExtractor previewExtractor;
    private final MaterialAccessTokenService accessTokenService;
    private final StudentIdentityResolver studentResolver;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<MaterialCategoryDto> getCategories() {
        return categoryRepository.findByIsActiveTrueOrderByNameAsc().stream()
                .map(c -> MaterialCategoryDto.builder()
                        .id(c.getId())
                        .name(c.getName())
                        .description(c.getDescription())
                        .colorHex(c.getColorHex())
                        .isActive(c.getIsActive())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public MaterialCategoryDto createCategory(CreateMaterialCategoryRequest request, CustomUserDetails userDetails) {
        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new BadRequestException("Material category '" + name + "' already exists.");
        }
        MaterialCategory cat = new MaterialCategory();
        cat.setName(name);
        cat.setDescription(request.getDescription());
        cat.setColorHex(StringUtils.hasText(request.getColorHex()) ? request.getColorHex() : "#1e40af");
        cat.setIsActive(true);
        cat.setCreatedBy(userDetails.getId());
        MaterialCategory saved = categoryRepository.save(cat);

        return MaterialCategoryDto.builder()
                .id(saved.getId())
                .name(saved.getName())
                .description(saved.getDescription())
                .colorHex(saved.getColorHex())
                .isActive(saved.getIsActive())
                .build();
    }

    @Override
    @Transactional
    public List<CourseMaterialDto> uploadMaterials(
            List<MultipartFile> files,
            String title,
            String description,
            Long categoryId,
            Long courseId,
            Long batchId,
            String subject,
            String topic,
            Boolean isPublished,
            Boolean isEnabled,
            LocalDateTime availableFrom,
            LocalDateTime availableUntil,
            List<Long> assignBatchIds,
            List<Long> assignStudentIds,
            CustomUserDetails userDetails
    ) {
        if (files == null || files.isEmpty()) {
            throw new BadRequestException("At least one material file is required.");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        Batch primaryBatch = null;
        if (batchId != null) {
            primaryBatch = batchRepository.findById(batchId)
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + batchId));
        }

        MaterialCategory category = null;
        if (categoryId != null) {
            category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
        }

        List<CourseMaterialDto> uploaded = new ArrayList<>();
        boolean publishFlag = Boolean.TRUE.equals(isPublished);
        boolean enableFlag = isEnabled == null || isEnabled;

        for (MultipartFile file : files) {
            MaterialSecurityValidator.ValidatedFile vf = securityValidator.validate(file);
            String resolvedTitle = (files.size() == 1 && StringUtils.hasText(title))
                    ? title.trim()
                    : stripExtension(vf.sanitizedFileName());

            CourseMaterial material = new CourseMaterial();
            material.setTitle(resolvedTitle);
            material.setDescription(description);
            material.setCategory(category);
            material.setCourse(course);
            material.setBatch(primaryBatch);
            material.setSubject(StringUtils.hasText(subject) ? subject.trim() : null);
            material.setTopic(StringUtils.hasText(topic) ? topic.trim() : null);
            material.setMaterialType(vf.materialType());
            material.setFileName(vf.sanitizedFileName());
            material.setMimeType(vf.mimeType());
            material.setFileSize((long) vf.bytes().length);
            material.setVersion(1);
            material.setIsPublished(publishFlag);
            material.setIsEnabled(enableFlag);
            material.setAvailableFrom(availableFrom);
            material.setAvailableUntil(availableUntil);
            material.setViewCount(0L);
            material.setIsDeleted(false);
            material.setCreatedBy(userDetails.getId());
            material.setUpdatedBy(userDetails.getId());

            CourseMaterial savedMaterial = materialRepository.save(material);

            MaterialFileContent content = new MaterialFileContent();
            content.setMaterial(savedMaterial);
            content.setVersion(1);
            content.setFileName(vf.sanitizedFileName());
            content.setMimeType(vf.mimeType());
            content.setFileSize((long) vf.bytes().length);
            content.setSha256Checksum(vf.sha256Checksum());
            content.setFileData(vf.bytes());
            content.setIsCurrent(true);
            content.setUploadedBy(userDetails.getId());
            fileContentRepository.save(content);

            // Save explicit initial access rules if supplied
            createInitialAccessRules(savedMaterial, primaryBatch, assignBatchIds, assignStudentIds, availableFrom, availableUntil, userDetails.getId());

            if (publishFlag && enableFlag) {
                notifyEligibleStudentsForMaterial(savedMaterial, NotificationType.MATERIAL_UPLOADED,
                        "New Study Material: " + savedMaterial.getTitle(),
                        "A new " + savedMaterial.getMaterialType() + " material has been published for your course.");
            }

            auditService.logEvent(
                    userDetails.getId(),
                    "MATERIAL_UPLOAD",
                    "CourseMaterial",
                    String.valueOf(savedMaterial.getId()),
                    "Uploaded material '" + savedMaterial.getTitle() + "' (" + vf.sanitizedFileName() + ")",
                    null, null, null, null, "SUCCESS"
            );

            uploaded.add(mapToAdminDto(savedMaterial));
        }

        return uploaded;
    }

    private void createInitialAccessRules(
            CourseMaterial material,
            Batch primaryBatch,
            List<Long> assignBatchIds,
            List<Long> assignStudentIds,
            LocalDateTime availableFrom,
            LocalDateTime availableUntil,
            Long grantedBy
    ) {
        Set<Long> batchesToGrant = new LinkedHashSet<>();
        if (assignBatchIds != null) {
            batchesToGrant.addAll(assignBatchIds);
        }
        if (batchesToGrant.isEmpty() && primaryBatch != null && (assignStudentIds == null || assignStudentIds.isEmpty())) {
            batchesToGrant.add(primaryBatch.getId());
        }

        for (Long bId : batchesToGrant) {
            batchRepository.findById(bId).ifPresent(batch -> {
                MaterialAccess rule = new MaterialAccess();
                rule.setMaterial(material);
                rule.setAccessScope(MaterialAccessScope.BATCH);
                rule.setBatch(batch);
                rule.setPermissionType(MaterialPermissionType.GRANT);
                rule.setIsActive(true);
                rule.setAvailableFrom(availableFrom);
                rule.setAvailableUntil(availableUntil);
                rule.setGrantedBy(grantedBy);
                accessRepository.save(rule);
            });
        }

        if (assignStudentIds != null) {
            for (Long sId : assignStudentIds) {
                studentRepository.findById(sId).ifPresent(student -> {
                    MaterialAccess rule = new MaterialAccess();
                    rule.setMaterial(material);
                    rule.setAccessScope(MaterialAccessScope.STUDENT);
                    rule.setStudent(student);
                    rule.setPermissionType(MaterialPermissionType.GRANT);
                    rule.setIsActive(true);
                    rule.setAvailableFrom(availableFrom);
                    rule.setAvailableUntil(availableUntil);
                    rule.setGrantedBy(grantedBy);
                    accessRepository.save(rule);
                });
            }
        }
    }

    @Override
    @Transactional
    public CourseMaterialDto updateMaterial(Long materialId, UpdateMaterialRequest request, CustomUserDetails userDetails) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        Batch batch = null;
        if (request.getBatchId() != null) {
            batch = batchRepository.findById(request.getBatchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));
        }

        MaterialCategory category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));
        }

        boolean wasPublished = Boolean.TRUE.equals(material.getIsPublished());
        material.setTitle(request.getTitle().trim());
        material.setDescription(request.getDescription());
        material.setCategory(category);
        material.setCourse(course);
        material.setBatch(batch);
        material.setSubject(StringUtils.hasText(request.getSubject()) ? request.getSubject().trim() : null);
        material.setTopic(StringUtils.hasText(request.getTopic()) ? request.getTopic().trim() : null);
        if (request.getIsPublished() != null) {
            material.setIsPublished(request.getIsPublished());
        }
        if (request.getIsEnabled() != null) {
            material.setIsEnabled(request.getIsEnabled());
        }
        material.setAvailableFrom(request.getAvailableFrom());
        material.setAvailableUntil(request.getAvailableUntil());
        material.setUpdatedBy(userDetails.getId());

        CourseMaterial saved = materialRepository.save(material);

        if (!wasPublished && Boolean.TRUE.equals(saved.getIsPublished()) && Boolean.TRUE.equals(saved.getIsEnabled())) {
            notifyEligibleStudentsForMaterial(saved, NotificationType.MATERIAL_UPLOADED,
                    "New Study Material: " + saved.getTitle(),
                    "A new " + saved.getMaterialType() + " material is now available to view.");
        }

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_UPDATE", "CourseMaterial", String.valueOf(saved.getId()),
                "Updated metadata for material '" + saved.getTitle() + "'", null, null, null, null, "SUCCESS"
        );

        return mapToAdminDto(saved);
    }

    @Override
    @Transactional
    public CourseMaterialDto replaceMaterialFile(Long materialId, MultipartFile file, CustomUserDetails userDetails) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        MaterialSecurityValidator.ValidatedFile vf = securityValidator.validate(file);
        int nextVersion = (material.getVersion() != null ? material.getVersion() : 1) + 1;

        fileContentRepository.markOldVersionsNonCurrent(material.getId());

        MaterialFileContent newContent = new MaterialFileContent();
        newContent.setMaterial(material);
        newContent.setVersion(nextVersion);
        newContent.setFileName(vf.sanitizedFileName());
        newContent.setMimeType(vf.mimeType());
        newContent.setFileSize((long) vf.bytes().length);
        newContent.setSha256Checksum(vf.sha256Checksum());
        newContent.setFileData(vf.bytes());
        newContent.setIsCurrent(true);
        newContent.setUploadedBy(userDetails.getId());
        fileContentRepository.save(newContent);

        material.setFileName(vf.sanitizedFileName());
        material.setMimeType(vf.mimeType());
        material.setFileSize((long) vf.bytes().length);
        material.setMaterialType(vf.materialType());
        material.setVersion(nextVersion);
        material.setUpdatedBy(userDetails.getId());
        CourseMaterial saved = materialRepository.save(material);

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_REPLACE", "CourseMaterial", String.valueOf(saved.getId()),
                "Replaced file for material '" + saved.getTitle() + "' -> v" + nextVersion, null, null, null, null, "SUCCESS"
        );

        return mapToAdminDto(saved);
    }

    @Override
    @Transactional
    public CourseMaterialDto togglePublish(Long materialId, boolean published, CustomUserDetails userDetails) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));
        material.setIsPublished(published);
        material.setUpdatedBy(userDetails.getId());
        CourseMaterial saved = materialRepository.save(material);

        if (published && Boolean.TRUE.equals(saved.getIsEnabled())) {
            notifyEligibleStudentsForMaterial(saved, NotificationType.MATERIAL_UPLOADED,
                    "New Study Material: " + saved.getTitle(),
                    "Course material '" + saved.getTitle() + "' has been published.");
        }

        auditService.logEvent(
                userDetails.getId(), published ? "MATERIAL_PUBLISH" : "MATERIAL_UNPUBLISH",
                "CourseMaterial", String.valueOf(saved.getId()),
                (published ? "Published" : "Unpublished") + " material '" + saved.getTitle() + "'",
                null, null, null, null, "SUCCESS"
        );
        return mapToAdminDto(saved);
    }

    @Override
    @Transactional
    public CourseMaterialDto toggleEnabled(Long materialId, boolean enabled, CustomUserDetails userDetails) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));
        material.setIsEnabled(enabled);
        material.setUpdatedBy(userDetails.getId());
        CourseMaterial saved = materialRepository.save(material);

        auditService.logEvent(
                userDetails.getId(), enabled ? "MATERIAL_ENABLE" : "MATERIAL_DISABLE",
                "CourseMaterial", String.valueOf(saved.getId()),
                (enabled ? "Enabled" : "Disabled") + " access for material '" + saved.getTitle() + "'",
                null, null, null, null, "SUCCESS"
        );
        return mapToAdminDto(saved);
    }

    @Override
    @Transactional
    public void deleteMaterial(Long materialId, CustomUserDetails userDetails) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));
        material.setIsDeleted(true);
        material.setIsPublished(false);
        material.setIsEnabled(false);
        material.setUpdatedBy(userDetails.getId());
        materialRepository.save(material);

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_DELETE", "CourseMaterial", String.valueOf(material.getId()),
                "Deleted material '" + material.getTitle() + "'", null, null, null, null, "SUCCESS"
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CourseMaterialDto> searchAdminMaterials(
            String search,
            Long courseId,
            Long batchId,
            Long categoryId,
            MaterialType materialType,
            Boolean published,
            String subject,
            Pageable pageable
    ) {
        return materialRepository.searchAdminMaterials(search, courseId, batchId, categoryId, materialType, published, subject, pageable)
                .map(this::mapToAdminDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MaterialAccessRuleDto> getAccessRules(Long materialId) {
        materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));
        return accessRepository.findByMaterialIdWithTargets(materialId).stream()
                .map(this::mapAccessRule)
                .toList();
    }

    @Override
    @Transactional
    public List<MaterialAccessRuleDto> assignAccess(Long materialId, MaterialAccessAssignmentRequest request, CustomUserDetails userDetails) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        if (Boolean.TRUE.equals(request.getReplaceExisting())) {
            List<MaterialAccess> existing = accessRepository.findByMaterialIdAndIsActiveTrue(materialId);
            for (MaterialAccess rule : existing) {
                rule.setIsActive(false);
                accessRepository.save(rule);
            }
        }

        boolean activeFlag = request.getIsActive() == null || request.getIsActive();
        Set<Long> grantedStudentIds = new LinkedHashSet<>();
        Set<Long> revokedStudentIds = new LinkedHashSet<>();

        if (Boolean.TRUE.equals(request.getAllCourse())) {
            MaterialAccess rule = new MaterialAccess();
            rule.setMaterial(material);
            rule.setAccessScope(MaterialAccessScope.ALL_COURSE);
            rule.setPermissionType(MaterialPermissionType.GRANT);
            rule.setIsActive(activeFlag);
            rule.setAvailableFrom(request.getAvailableFrom());
            rule.setAvailableUntil(request.getAvailableUntil());
            rule.setNotes(request.getNotes());
            rule.setGrantedBy(userDetails.getId());
            accessRepository.save(rule);
        }

        if (request.getBatchIds() != null) {
            for (Long bId : request.getBatchIds()) {
                Batch batch = batchRepository.findById(bId)
                        .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + bId));
                MaterialAccess rule = new MaterialAccess();
                rule.setMaterial(material);
                rule.setAccessScope(MaterialAccessScope.BATCH);
                rule.setBatch(batch);
                rule.setPermissionType(MaterialPermissionType.GRANT);
                rule.setIsActive(activeFlag);
                rule.setAvailableFrom(request.getAvailableFrom());
                rule.setAvailableUntil(request.getAvailableUntil());
                rule.setNotes(request.getNotes());
                rule.setGrantedBy(userDetails.getId());
                accessRepository.save(rule);

                studentRepository.findByBatchId(batch.getId()).forEach(s -> grantedStudentIds.add(s.getId()));
            }
        }

        if (request.getGrantStudentIds() != null) {
            for (Long sId : request.getGrantStudentIds()) {
                Student student = studentRepository.findById(sId)
                        .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + sId));
                MaterialAccess rule = new MaterialAccess();
                rule.setMaterial(material);
                rule.setAccessScope(MaterialAccessScope.STUDENT);
                rule.setStudent(student);
                rule.setPermissionType(MaterialPermissionType.GRANT);
                rule.setIsActive(activeFlag);
                rule.setAvailableFrom(request.getAvailableFrom());
                rule.setAvailableUntil(request.getAvailableUntil());
                rule.setNotes(request.getNotes());
                rule.setGrantedBy(userDetails.getId());
                accessRepository.save(rule);
                grantedStudentIds.add(student.getId());
            }
        }

        if (request.getRevokeStudentIds() != null) {
            for (Long sId : request.getRevokeStudentIds()) {
                Student student = studentRepository.findById(sId)
                        .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + sId));
                MaterialAccess rule = new MaterialAccess();
                rule.setMaterial(material);
                rule.setAccessScope(MaterialAccessScope.STUDENT);
                rule.setStudent(student);
                rule.setPermissionType(MaterialPermissionType.REVOKE);
                rule.setIsActive(true);
                rule.setNotes(request.getNotes());
                rule.setGrantedBy(userDetails.getId());
                accessRepository.save(rule);
                revokedStudentIds.add(student.getId());
                grantedStudentIds.remove(student.getId());
            }
        }

        if (Boolean.TRUE.equals(material.getIsPublished()) && Boolean.TRUE.equals(material.getIsEnabled())) {
            for (Long sid : grantedStudentIds) {
                studentRepository.findById(sid).ifPresent(s -> notifyStudent(
                        s, NotificationType.MATERIAL_ACCESS_GRANTED,
                        "Material Access Granted: " + material.getTitle(),
                        "You now have access to view '" + material.getTitle() + "'.",
                        "/materials", "MATERIAL_GRANT_" + material.getId() + "_" + sid + "_" + System.currentTimeMillis()
                ));
            }
            for (Long sid : revokedStudentIds) {
                studentRepository.findById(sid).ifPresent(s -> notifyStudent(
                        s, NotificationType.MATERIAL_ACCESS_REVOKED,
                        "Material Access Updated: " + material.getTitle(),
                        "Your access to '" + material.getTitle() + "' has been restricted by the administrator.",
                        "/materials", "MATERIAL_REVOKE_" + material.getId() + "_" + sid + "_" + System.currentTimeMillis()
                ));
            }
        }

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_ACCESS_UPDATE", "CourseMaterial", String.valueOf(material.getId()),
                "Updated access assignments for material '" + material.getTitle() + "'", null, null, null, null, "SUCCESS"
        );

        return getAccessRules(materialId);
    }

    @Override
    @Transactional
    public void revokeAccessRule(Long ruleId, CustomUserDetails userDetails) {
        MaterialAccess rule = accessRepository.findById(ruleId)
                .orElseThrow(() -> new ResourceNotFoundException("Access rule not found with id: " + ruleId));
        rule.setIsActive(false);
        accessRepository.save(rule);

        if (rule.getStudent() != null) {
            notifyStudent(
                    rule.getStudent(), NotificationType.MATERIAL_ACCESS_REVOKED,
                    "Material Access Revoked: " + rule.getMaterial().getTitle(),
                    "Your access to '" + rule.getMaterial().getTitle() + "' was revoked.",
                    "/materials", "RULE_REVOKE_" + rule.getId() + "_" + System.currentTimeMillis()
            );
        }

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_ACCESS_REVOKE", "MaterialAccess", String.valueOf(rule.getId()),
                "Revoked access rule #" + rule.getId() + " for material '" + rule.getMaterial().getTitle() + "'",
                null, null, null, null, "SUCCESS"
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<MaterialViewLogDto> getAccessLogs(Long materialId, Pageable pageable) {
        return viewLogRepository.findAccessLogs(materialId, pageable).map(l -> MaterialViewLogDto.builder()
                .id(l.getId())
                .materialId(l.getMaterial().getId())
                .materialTitle(l.getMaterial().getTitle())
                .userId(l.getUser().getId())
                .username(l.getUser().getUsername())
                .studentId(l.getStudent() != null ? l.getStudent().getId() : null)
                .studentCode(l.getStudent() != null ? l.getStudent().getStudentCode() : null)
                .studentName(l.getStudent() != null ? l.getStudent().getFullName() : l.getUser().getFullName())
                .viewedAt(l.getViewedAt())
                .completed(l.getCompleted())
                .accessSource(l.getAccessSource())
                .ipAddress(l.getIpAddress())
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public MaterialFileContent getAdminDownloadContent(Long materialId, CustomUserDetails userDetails) {
        if (!studentResolver.isSuperAdmin(userDetails)) {
            throw new AccessDeniedException("Only Super Admin is permitted to download original course materials.");
        }
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_ADMIN_DOWNLOAD", "CourseMaterial", String.valueOf(material.getId()),
                "Super Admin downloaded original material '" + material.getTitle() + "'", null, null, null, null, "SUCCESS"
        );

        return fileContentRepository.findByMaterialIdAndIsCurrentTrue(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Stored binary file missing for material id: " + materialId));
    }

    // ==================== STUDENT VIEW-ONLY METHODS ====================

    @Override
    @Transactional(readOnly = true)
    public Page<CourseMaterialDto> getStudentMaterials(
            CustomUserDetails userDetails,
            String search,
            Long categoryId,
            MaterialType materialType,
            String subject,
            boolean bookmarkedOnly,
            Pageable pageable
    ) {
        return getStudentMaterials(userDetails, search, categoryId, materialType, subject, bookmarkedOnly, pageable, null);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CourseMaterialDto> getStudentMaterials(
            CustomUserDetails userDetails,
            String search,
            Long categoryId,
            MaterialType materialType,
            String subject,
            boolean bookmarkedOnly,
            Pageable pageable,
            Long previewStudentId
    ) {
        Optional<Student> studentOpt = studentResolver.resolveStudentOrPreview(userDetails, previewStudentId);
        if (studentOpt.isEmpty()) {
            if (studentResolver.isSuperAdmin(userDetails)) {
                return new PageImpl<>(List.of(), pageable, 0);
            }
            studentResolver.requireStudent(userDetails);
        }
        Student student = studentOpt.get();
        LocalDateTime now = LocalDateTime.now();

        List<CourseMaterial> candidates = materialRepository.findAllPublishedActive();
        Map<Long, List<MaterialAccess>> accessMap = loadRulesByMaterial(candidates);
        Set<Long> bookmarkedIds = bookmarkRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .map(b -> b.getMaterial().getId())
                .collect(Collectors.toSet());
        Map<Long, MaterialLearningProgress> progressMap = progressRepository.findByStudentIdOrderByLastViewedAtDesc(student.getId()).stream()
                .collect(Collectors.toMap(p -> p.getMaterial().getId(), p -> p, (a, b) -> a));

        List<CourseMaterialDto> filtered = candidates.stream()
                .filter(m -> isStudentAuthorized(m, student, accessMap.getOrDefault(m.getId(), List.of()), now))
                .filter(m -> !bookmarkedOnly || bookmarkedIds.contains(m.getId()))
                .filter(m -> categoryId == null || (m.getCategory() != null && categoryId.equals(m.getCategory().getId())))
                .filter(m -> materialType == null || materialType == m.getMaterialType())
                .filter(m -> !StringUtils.hasText(subject) || (m.getSubject() != null && m.getSubject().toLowerCase().contains(subject.toLowerCase())))
                .filter(m -> !StringUtils.hasText(search) || matchesSearch(m, search))
                .map(m -> mapToStudentDto(m, bookmarkedIds.contains(m.getId()), progressMap.get(m.getId()), now))
                .toList();

        int start = (int) pageable.getOffset();
        if (start >= filtered.size()) {
            return new PageImpl<>(List.of(), pageable, filtered.size());
        }
        int end = Math.min(start + pageable.getPageSize(), filtered.size());
        return new PageImpl<>(filtered.subList(start, end), pageable, filtered.size());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseMaterialDto> getRecentlyViewedMaterials(CustomUserDetails userDetails, int limit) {
        return getRecentlyViewedMaterials(userDetails, limit, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseMaterialDto> getRecentlyViewedMaterials(CustomUserDetails userDetails, int limit, Long previewStudentId) {
        Optional<Student> studentOpt = studentResolver.resolveStudentOrPreview(userDetails, previewStudentId);
        if (studentOpt.isEmpty()) {
            if (studentResolver.isSuperAdmin(userDetails)) {
                return List.of();
            }
            studentResolver.requireStudent(userDetails);
        }
        Student student = studentOpt.get();
        LocalDateTime now = LocalDateTime.now();
        Set<Long> bookmarkedIds = bookmarkRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .map(b -> b.getMaterial().getId())
                .collect(Collectors.toSet());
        Map<Long, MaterialLearningProgress> progressMap = progressRepository.findByStudentIdOrderByLastViewedAtDesc(student.getId()).stream()
                .collect(Collectors.toMap(p -> p.getMaterial().getId(), p -> p, (a, b) -> a));

        List<MaterialViewLog> logs = viewLogRepository.findRecentByStudentId(student.getId(), PageRequest.of(0, Math.max(limit * 3, 20)));
        Map<Long, CourseMaterial> distinct = new LinkedHashMap<>();
        for (MaterialViewLog l : logs) {
            CourseMaterial m = l.getMaterial();
            if (!distinct.containsKey(m.getId()) && Boolean.FALSE.equals(m.getIsDeleted())) {
                List<MaterialAccess> rules = accessRepository.findByMaterialIdAndIsActiveTrue(m.getId());
                if (isStudentAuthorized(m, student, rules, now)) {
                    distinct.put(m.getId(), m);
                }
            }
            if (distinct.size() >= limit) break;
        }

        return distinct.values().stream()
                .map(m -> mapToStudentDto(m, bookmarkedIds.contains(m.getId()), progressMap.get(m.getId()), now))
                .toList();
    }

    @Override
    @Transactional
    public void setBookmark(Long materialId, boolean bookmarked, CustomUserDetails userDetails) {
        Student student = studentResolver.requireStudent(userDetails);
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        assertStudentCanAccess(material, student);

        if (bookmarked) {
            if (!bookmarkRepository.existsByMaterialIdAndStudentId(materialId, student.getId())) {
                MaterialBookmark bm = new MaterialBookmark();
                bm.setMaterial(material);
                bm.setStudent(student);
                bookmarkRepository.save(bm);
            }
        } else {
            bookmarkRepository.deleteByMaterialIdAndStudentId(materialId, student.getId());
        }
    }

    @Override
    @Transactional
    public MaterialViewSessionDto createViewSession(Long materialId, CustomUserDetails userDetails, String ipAddress) {
        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        boolean isSuperAdmin = studentResolver.isSuperAdmin(userDetails);
        Student student = null;
        if (!isSuperAdmin) {
            student = studentResolver.requireStudent(userDetails);
            assertStudentCanAccess(material, student);
        }

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new AccessDeniedException("User account not found."));

        LocalDateTime now = LocalDateTime.now();

        MaterialViewLog viewLog = new MaterialViewLog();
        viewLog.setMaterial(material);
        viewLog.setUser(user);
        viewLog.setStudent(student);
        viewLog.setCompleted(true);
        viewLog.setAccessSource("WEB_VIEWER");
        viewLog.setIpAddress(ipAddress);
        viewLogRepository.save(viewLog);

        material.setViewCount((material.getViewCount() != null ? material.getViewCount() : 0L) + 1L);
        materialRepository.save(material);

        if (student != null) {
            final Student finalStudent = student;
            MaterialLearningProgress progress = progressRepository.findByMaterialIdAndStudentId(materialId, student.getId())
                    .orElseGet(() -> {
                        MaterialLearningProgress p = new MaterialLearningProgress();
                        p.setMaterial(material);
                        p.setStudent(finalStudent);
                        return p;
                    });
            progress.setProgressPercent(100);
            progress.setIsCompleted(true);
            progress.setLastViewedAt(now);
            if (progress.getCompletedAt() == null) {
                progress.setCompletedAt(now);
            }
            progressRepository.save(progress);
        }

        auditService.logEvent(
                userDetails.getId(), "MATERIAL_VIEW", "CourseMaterial", String.valueOf(material.getId()),
                (isSuperAdmin ? "Super Admin" : "Student " + student.getStudentCode()) + " opened material '" + material.getTitle() + "'",
                ipAddress, null, null, null, "SUCCESS"
        );

        String streamToken = accessTokenService.generateStreamToken(userDetails, material.getId(), material.getVersion());
        String viewerMode = resolveViewerMode(material.getMaterialType());

        return MaterialViewSessionDto.builder()
                .materialId(material.getId())
                .title(material.getTitle())
                .materialType(material.getMaterialType())
                .mimeType(material.getMimeType())
                .viewerMode(viewerMode)
                .streamToken(streamToken)
                .streamPath("/materials/stream/" + material.getId() + "?vt=" + streamToken)
                .expiresInSeconds(MaterialAccessTokenService.STREAM_TOKEN_TTL_SECONDS)
                .allowDownload(isSuperAdmin)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public MaterialFileContent getAuthorizedStreamContent(Long materialId, String streamToken, CustomUserDetails userDetails) {
        validateStreamAccess(materialId, streamToken, userDetails);
        return fileContentRepository.findByMaterialIdAndIsCurrentTrue(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material file content missing for id: " + materialId));
    }

    @Override
    @Transactional(readOnly = true)
    public MaterialDocumentPreviewDto getOfficePreview(Long materialId, String streamToken, CustomUserDetails userDetails) {
        CourseMaterial material = validateStreamAccess(materialId, streamToken, userDetails);
        MaterialFileContent content = fileContentRepository.findByMaterialIdAndIsCurrentTrue(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material file content missing for id: " + materialId));
        return previewExtractor.extract(material.getId(), material.getTitle(), content.getFileName(), content.getFileData());
    }

    private CourseMaterial validateStreamAccess(Long materialId, String streamToken, CustomUserDetails userDetails) {
        if (!StringUtils.hasText(streamToken)) {
            throw new AccessDeniedException("Short-lived material view token is required.");
        }
        MaterialAccessTokenService.StreamTokenClaims claims;
        try {
            claims = accessTokenService.validateStreamToken(streamToken, materialId);
        } catch (Exception e) {
            throw new AccessDeniedException("Invalid or expired material view token.");
        }
        if (userDetails == null || !claims.userId().equals(userDetails.getId())) {
            throw new AccessDeniedException("Material view token does not match authenticated user.");
        }

        CourseMaterial material = materialRepository.findByIdAndIsDeletedFalse(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));

        if (!studentResolver.isSuperAdmin(userDetails)) {
            Student student = studentResolver.requireStudent(userDetails);
            assertStudentCanAccess(material, student);
        }
        return material;
    }

    private void assertStudentCanAccess(CourseMaterial material, Student student) {
        List<MaterialAccess> rules = accessRepository.findByMaterialIdAndIsActiveTrue(material.getId());
        if (!isStudentAuthorized(material, student, rules, LocalDateTime.now())) {
            throw new AccessDeniedException("You do not have permission to access this course material.");
        }
    }

    public boolean isStudentAuthorized(CourseMaterial material, Student student, List<MaterialAccess> rules, LocalDateTime now) {
        if (material == null || student == null) return false;
        if (Boolean.TRUE.equals(material.getIsDeleted()) || !Boolean.TRUE.equals(material.getIsPublished()) || !Boolean.TRUE.equals(material.getIsEnabled())) {
            return false;
        }
        if (material.getAvailableFrom() != null && now.isBefore(material.getAvailableFrom())) {
            return false;
        }
        if (material.getAvailableUntil() != null && now.isAfter(material.getAvailableUntil())) {
            return false;
        }

        List<MaterialAccess> activeRules = rules.stream()
                .filter(r -> Boolean.TRUE.equals(r.getIsActive()))
                .filter(r -> r.getAvailableFrom() == null || !now.isBefore(r.getAvailableFrom()))
                .filter(r -> r.getAvailableUntil() == null || !now.isAfter(r.getAvailableUntil()))
                .toList();

        // Explicit per-student REVOKE always takes precedence
        boolean explicitlyRevoked = activeRules.stream().anyMatch(r ->
                r.getPermissionType() == MaterialPermissionType.REVOKE
                        && r.getStudent() != null
                        && r.getStudent().getId().equals(student.getId()));
        if (explicitlyRevoked) {
            return false;
        }

        List<MaterialAccess> grantRules = activeRules.stream()
                .filter(r -> r.getPermissionType() == MaterialPermissionType.GRANT)
                .toList();

        Long studentBatchId = student.getBatch() != null ? student.getBatch().getId() : null;
        Long studentCourseId = (student.getBatch() != null && student.getBatch().getCourse() != null)
                ? student.getBatch().getCourse().getId() : null;

        if (!grantRules.isEmpty()) {
            return grantRules.stream().anyMatch(r -> switch (r.getAccessScope()) {
                case STUDENT -> r.getStudent() != null && r.getStudent().getId().equals(student.getId());
                case BATCH -> r.getBatch() != null && studentBatchId != null && r.getBatch().getId().equals(studentBatchId);
                case ALL_COURSE -> studentCourseId != null && material.getCourse() != null && studentCourseId.equals(material.getCourse().getId());
            });
        }

        // Default implicit visibility when no explicit rules exist on the material
        if (material.getBatch() != null) {
            return studentBatchId != null && material.getBatch().getId().equals(studentBatchId);
        }
        return studentCourseId != null && material.getCourse() != null && studentCourseId.equals(material.getCourse().getId());
    }

    private Map<Long, List<MaterialAccess>> loadRulesByMaterial(List<CourseMaterial> materials) {
        Map<Long, List<MaterialAccess>> map = new HashMap<>();
        for (CourseMaterial m : materials) {
            map.put(m.getId(), accessRepository.findByMaterialIdAndIsActiveTrue(m.getId()));
        }
        return map;
    }

    private void notifyEligibleStudentsForMaterial(CourseMaterial material, NotificationType type, String title, String message) {
        List<MaterialAccess> rules = accessRepository.findByMaterialIdAndIsActiveTrue(material.getId());
        List<Student> candidates = material.getBatch() != null
                ? studentRepository.findByBatchId(material.getBatch().getId())
                : studentRepository.findAll();

        LocalDateTime now = LocalDateTime.now();
        for (Student student : candidates) {
            if (isStudentAuthorized(material, student, rules, now)) {
                notifyStudent(student, type, title, message, "/materials",
                        type.name() + "_" + material.getId() + "_" + student.getId());
            }
        }
    }

    private void notifyStudent(Student student, NotificationType type, String title, String message, String actionUrl, String idempotencyKey) {
        if (student == null || student.getUser() == null) return;
        if (notificationRepository.existsByIdempotencyKey(idempotencyKey)) return;

        Notification notif = Notification.builder()
                .recipient(student.getUser())
                .student(student)
                .type(type)
                .title(title.length() > 145 ? title.substring(0, 145) : title)
                .message(message)
                .priority(NotificationPriority.NORMAL)
                .isRead(false)
                .actionUrl(actionUrl)
                .referenceType("COURSE_MATERIAL")
                .idempotencyKey(idempotencyKey)
                .build();
        notificationRepository.save(notif);
    }

    private String resolveViewerMode(MaterialType type) {
        return switch (type) {
            case PDF -> "PDF";
            case IMAGE -> "IMAGE";
            case VIDEO -> "VIDEO";
            case DOCUMENT, PRESENTATION, SPREADSHEET -> "OFFICE_PREVIEW";
        };
    }

    private boolean matchesSearch(CourseMaterial m, String q) {
        String lower = q.toLowerCase();
        return (m.getTitle() != null && m.getTitle().toLowerCase().contains(lower))
                || (m.getDescription() != null && m.getDescription().toLowerCase().contains(lower))
                || (m.getSubject() != null && m.getSubject().toLowerCase().contains(lower))
                || (m.getTopic() != null && m.getTopic().toLowerCase().contains(lower))
                || (m.getCategory() != null && m.getCategory().getName().toLowerCase().contains(lower));
    }

    private CourseMaterialDto mapToAdminDto(CourseMaterial m) {
        List<MaterialAccess> rules = accessRepository.findByMaterialIdAndIsActiveTrue(m.getId());
        String summary;
        if (rules.isEmpty()) {
            summary = m.getBatch() != null
                    ? "Batch #" + m.getBatch().getBatchNumber()
                    : "All " + m.getCourse().getCourseName() + " Students";
        } else {
            long batchGrants = rules.stream().filter(r -> r.getPermissionType() == MaterialPermissionType.GRANT && r.getAccessScope() == MaterialAccessScope.BATCH).count();
            long studentGrants = rules.stream().filter(r -> r.getPermissionType() == MaterialPermissionType.GRANT && r.getAccessScope() == MaterialAccessScope.STUDENT).count();
            long revokes = rules.stream().filter(r -> r.getPermissionType() == MaterialPermissionType.REVOKE).count();
            long courseGrants = rules.stream().filter(r -> r.getPermissionType() == MaterialPermissionType.GRANT && r.getAccessScope() == MaterialAccessScope.ALL_COURSE).count();
            List<String> parts = new ArrayList<>();
            if (courseGrants > 0) parts.add("Entire Course");
            if (batchGrants > 0) parts.add(batchGrants + " Batch" + (batchGrants > 1 ? "es" : ""));
            if (studentGrants > 0) parts.add(studentGrants + " Student" + (studentGrants > 1 ? "s" : ""));
            if (revokes > 0) parts.add(revokes + " Revoked");
            summary = String.join(", ", parts);
        }

        return CourseMaterialDto.builder()
                .id(m.getId())
                .title(m.getTitle())
                .description(m.getDescription())
                .categoryId(m.getCategory() != null ? m.getCategory().getId() : null)
                .categoryName(m.getCategory() != null ? m.getCategory().getName() : null)
                .categoryColor(m.getCategory() != null ? m.getCategory().getColorHex() : null)
                .courseId(m.getCourse().getId())
                .courseName(m.getCourse().getCourseName())
                .batchId(m.getBatch() != null ? m.getBatch().getId() : null)
                .batchNumber(m.getBatch() != null ? m.getBatch().getBatchNumber() : null)
                .batchName(m.getBatch() != null ? m.getBatch().getBatchName() : null)
                .subject(m.getSubject())
                .topic(m.getTopic())
                .materialType(m.getMaterialType())
                .fileName(m.getFileName())
                .mimeType(m.getMimeType())
                .fileSize(m.getFileSize())
                .version(m.getVersion())
                .isPublished(m.getIsPublished())
                .isEnabled(m.getIsEnabled())
                .availableFrom(m.getAvailableFrom())
                .availableUntil(m.getAvailableUntil())
                .viewCount(m.getViewCount())
                .uniqueViewers(viewLogRepository.countDistinctStudentsByMaterialId(m.getId()))
                .accessSummary(summary)
                .isNew(m.getCreatedAt() != null && m.getCreatedAt().isAfter(LocalDateTime.now().minusDays(7)))
                .createdAt(m.getCreatedAt())
                .updatedAt(m.getUpdatedAt())
                .build();
    }

    private CourseMaterialDto mapToStudentDto(CourseMaterial m, boolean bookmarked, MaterialLearningProgress progress, LocalDateTime now) {
        return CourseMaterialDto.builder()
                .id(m.getId())
                .title(m.getTitle())
                .description(m.getDescription())
                .categoryId(m.getCategory() != null ? m.getCategory().getId() : null)
                .categoryName(m.getCategory() != null ? m.getCategory().getName() : null)
                .categoryColor(m.getCategory() != null ? m.getCategory().getColorHex() : null)
                .courseId(m.getCourse().getId())
                .courseName(m.getCourse().getCourseName())
                .batchId(m.getBatch() != null ? m.getBatch().getId() : null)
                .batchNumber(m.getBatch() != null ? m.getBatch().getBatchNumber() : null)
                .batchName(m.getBatch() != null ? m.getBatch().getBatchName() : null)
                .subject(m.getSubject())
                .topic(m.getTopic())
                .materialType(m.getMaterialType())
                .fileName(m.getFileName())
                .mimeType(m.getMimeType())
                .fileSize(m.getFileSize())
                .version(m.getVersion())
                .isPublished(m.getIsPublished())
                .isEnabled(m.getIsEnabled())
                .availableFrom(m.getAvailableFrom())
                .availableUntil(m.getAvailableUntil())
                .isNew(m.getCreatedAt() != null && m.getCreatedAt().isAfter(now.minusDays(7)))
                .bookmarked(bookmarked)
                .completed(progress != null && Boolean.TRUE.equals(progress.getIsCompleted()))
                .lastViewedAt(progress != null ? progress.getLastViewedAt() : null)
                .createdAt(m.getCreatedAt())
                .updatedAt(m.getUpdatedAt())
                .build();
    }

    private MaterialAccessRuleDto mapAccessRule(MaterialAccess r) {
        return MaterialAccessRuleDto.builder()
                .id(r.getId())
                .materialId(r.getMaterial().getId())
                .accessScope(r.getAccessScope())
                .batchId(r.getBatch() != null ? r.getBatch().getId() : null)
                .batchNumber(r.getBatch() != null ? r.getBatch().getBatchNumber() : null)
                .batchName(r.getBatch() != null ? r.getBatch().getBatchName() : null)
                .studentId(r.getStudent() != null ? r.getStudent().getId() : null)
                .studentCode(r.getStudent() != null ? r.getStudent().getStudentCode() : null)
                .studentName(r.getStudent() != null ? r.getStudent().getFullName() : null)
                .permissionType(r.getPermissionType())
                .isActive(r.getIsActive())
                .availableFrom(r.getAvailableFrom())
                .availableUntil(r.getAvailableUntil())
                .notes(r.getNotes())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private String stripExtension(String fileName) {
        int i = fileName.lastIndexOf('.');
        return i > 0 ? fileName.substring(0, i) : fileName;
    }
}

