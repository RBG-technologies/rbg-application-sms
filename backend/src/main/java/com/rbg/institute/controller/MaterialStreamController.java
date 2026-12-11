package com.rbg.institute.controller;

import com.rbg.institute.entity.MaterialFileContent;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.CourseMaterialService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;

@RestController
@RequestMapping("/api/materials/stream")
@PreAuthorize("hasAnyAuthority('MATERIAL_VIEW', 'ROLE_SUPER_ADMIN')")
@RequiredArgsConstructor
public class MaterialStreamController {

    private final CourseMaterialService materialService;

    @GetMapping("/{materialId}")
    public ResponseEntity<byte[]> streamMaterial(
            @PathVariable Long materialId,
            @RequestParam(value = "vt", required = false) String queryToken,
            @RequestHeader(value = "X-Material-View-Token", required = false) String headerToken,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String token = (headerToken != null && !headerToken.isBlank()) ? headerToken : queryToken;
        MaterialFileContent content = materialService.getAuthorizedStreamContent(materialId, token, userDetails);
        byte[] data = content.getFileData();
        long totalLength = data.length;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(content.getMimeType()));
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "inline");
        headers.set(HttpHeaders.CACHE_CONTROL, "no-store, no-cache, must-revalidate, private");
        headers.setPragma("no-cache");
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("X-Robots-Tag", "noindex, nofollow");
        headers.set(HttpHeaders.ACCEPT_RANGES, "bytes");

        if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
            String[] parts = rangeHeader.substring(6).split("-");
            long start = Long.parseLong(parts[0].isEmpty() ? "0" : parts[0]);
            long end = (parts.length > 1 && !parts[1].isEmpty())
                    ? Math.min(Long.parseLong(parts[1]), totalLength - 1)
                    : Math.min(start + 2 * 1024 * 1024 - 1, totalLength - 1);

            if (start >= totalLength || start > end) {
                headers.set(HttpHeaders.CONTENT_RANGE, "bytes */" + totalLength);
                return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE).headers(headers).build();
            }

            byte[] slice = Arrays.copyOfRange(data, (int) start, (int) end + 1);
            headers.setContentLength(slice.length);
            headers.set(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + totalLength);
            return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT).headers(headers).body(slice);
        }

        headers.setContentLength(totalLength);
        return ResponseEntity.ok().headers(headers).body(data);
    }
}

