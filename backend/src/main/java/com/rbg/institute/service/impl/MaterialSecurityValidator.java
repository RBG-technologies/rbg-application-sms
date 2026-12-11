package com.rbg.institute.service.impl;

import com.rbg.institute.enums.MaterialType;
import com.rbg.institute.exception.BadRequestException;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Component
public class MaterialSecurityValidator {

    private static final long MAX_FILE_SIZE_BYTES = 50L * 1024L * 1024L; // 50 MB

    private static final Map<String, MaterialType> EXTENSION_TO_TYPE = Map.ofEntries(
            Map.entry("pdf", MaterialType.PDF),
            Map.entry("doc", MaterialType.DOCUMENT),
            Map.entry("docx", MaterialType.DOCUMENT),
            Map.entry("ppt", MaterialType.PRESENTATION),
            Map.entry("pptx", MaterialType.PRESENTATION),
            Map.entry("xls", MaterialType.SPREADSHEET),
            Map.entry("xlsx", MaterialType.SPREADSHEET),
            Map.entry("png", MaterialType.IMAGE),
            Map.entry("jpg", MaterialType.IMAGE),
            Map.entry("jpeg", MaterialType.IMAGE),
            Map.entry("gif", MaterialType.IMAGE),
            Map.entry("webp", MaterialType.IMAGE),
            Map.entry("mp4", MaterialType.VIDEO),
            Map.entry("webm", MaterialType.VIDEO)
    );

    private static final Map<String, Set<String>> ALLOWED_MIME_BY_EXTENSION = Map.ofEntries(
            Map.entry("pdf", Set.of("application/pdf")),
            Map.entry("doc", Set.of("application/msword", "application/octet-stream")),
            Map.entry("docx", Set.of("application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip", "application/octet-stream")),
            Map.entry("ppt", Set.of("application/vnd.ms-powerpoint", "application/octet-stream")),
            Map.entry("pptx", Set.of("application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/zip", "application/octet-stream")),
            Map.entry("xls", Set.of("application/vnd.ms-excel", "application/octet-stream")),
            Map.entry("xlsx", Set.of("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/zip", "application/octet-stream")),
            Map.entry("png", Set.of("image/png")),
            Map.entry("jpg", Set.of("image/jpeg", "image/jpg")),
            Map.entry("jpeg", Set.of("image/jpeg", "image/jpg")),
            Map.entry("gif", Set.of("image/gif")),
            Map.entry("webp", Set.of("image/webp")),
            Map.entry("mp4", Set.of("video/mp4")),
            Map.entry("webm", Set.of("video/webm"))
    );

    private static final Map<String, String> CANONICAL_MIME_BY_EXTENSION = Map.ofEntries(
            Map.entry("pdf", "application/pdf"),
            Map.entry("doc", "application/msword"),
            Map.entry("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
            Map.entry("ppt", "application/vnd.ms-powerpoint"),
            Map.entry("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
            Map.entry("xls", "application/vnd.ms-excel"),
            Map.entry("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
            Map.entry("png", "image/png"),
            Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"),
            Map.entry("gif", "image/gif"),
            Map.entry("webp", "image/webp"),
            Map.entry("mp4", "video/mp4"),
            Map.entry("webm", "video/webm")
    );

    public record ValidatedFile(
            String sanitizedFileName,
            String extension,
            String mimeType,
            MaterialType materialType,
            byte[] bytes,
            String sha256Checksum
    ) {}

    public ValidatedFile validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded material file cannot be empty.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException("File exceeds maximum allowed size of 50 MB.");
        }

        String rawName = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "material"));
        if (rawName.contains("..") || rawName.contains("/") || rawName.contains("\\")) {
            throw new BadRequestException("Invalid filename containing path traversal characters.");
        }

        String ext = extractExtension(rawName);
        if (!EXTENSION_TO_TYPE.containsKey(ext)) {
            throw new BadRequestException("Unsupported file format '." + ext + "'. Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, PNG, JPG, JPEG, GIF, WEBP, MP4, WEBM.");
        }

        String reportedMime = file.getContentType() != null ? file.getContentType().toLowerCase().trim() : "";
        Set<String> allowedMimes = ALLOWED_MIME_BY_EXTENSION.get(ext);
        if (StringUtils.hasText(reportedMime) && !allowedMimes.contains(reportedMime)) {
            throw new BadRequestException("Invalid MIME type '" + reportedMime + "' for '." + ext + "' file.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Unable to read uploaded file payload.");
        }

        if (bytes.length < 4) {
            throw new BadRequestException("Uploaded file payload is corrupted or incomplete.");
        }

        validateMagicBytes(bytes, ext);

        String sanitized = rawName.replaceAll("[^a-zA-Z0-9._\\- ]", "_").trim();
        if (sanitized.isEmpty()) {
            sanitized = "material." + ext;
        }

        return new ValidatedFile(
                sanitized,
                ext,
                CANONICAL_MIME_BY_EXTENSION.get(ext),
                EXTENSION_TO_TYPE.get(ext),
                bytes,
                sha256Hex(bytes)
        );
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx <= 0 || idx == filename.length() - 1) {
            throw new BadRequestException("File must include a valid extension.");
        }
        return filename.substring(idx + 1).toLowerCase();
    }

    private void validateMagicBytes(byte[] b, String ext) {
        boolean valid = switch (ext) {
            case "pdf" -> b[0] == 0x25 && b[1] == 0x50 && b[2] == 0x44 && b[3] == 0x46; // %PDF
            case "docx", "pptx", "xlsx" -> b[0] == 0x50 && b[1] == 0x4B; // PK zip container
            case "doc", "ppt", "xls" ->
                    (b.length >= 8 && (b[0] & 0xFF) == 0xD0 && (b[1] & 0xFF) == 0xCF && (b[2] & 0xFF) == 0x11 && (b[3] & 0xFF) == 0xE0)
                    || (b[0] == 0x50 && b[1] == 0x4B); // OLE2 or OOXML
            case "png" -> (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47;
            case "jpg", "jpeg" -> (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
            case "gif" -> b[0] == 'G' && b[1] == 'I' && b[2] == 'F';
            case "webp" -> b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                    && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
            case "mp4" -> b.length >= 8 && b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p';
            case "webm" -> (b[0] & 0xFF) == 0x1A && (b[1] & 0xFF) == 0x45 && (b[2] & 0xFF) == 0xDF && (b[3] & 0xFF) == 0xA3;
            default -> false;
        };

        if (!valid) {
            throw new BadRequestException("File binary header does not match declared '." + ext + "' type.");
        }
    }

    private String sha256Hex(byte[] bytes) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}

