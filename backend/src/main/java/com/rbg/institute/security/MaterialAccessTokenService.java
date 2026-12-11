package com.rbg.institute.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class MaterialAccessTokenService {

    public static final long STREAM_TOKEN_TTL_SECONDS = 300L; // 5 minutes short-lived token
    private static final String PURPOSE = "MATERIAL_STREAM";

    private final SecretKey key;

    public MaterialAccessTokenService(
            @Value("${app.jwt.secret:404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970}") String secret
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateStreamToken(CustomUserDetails user, Long materialId, Integer version) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + STREAM_TOKEN_TTL_SECONDS * 1000L);

        return Jwts.builder()
                .subject(user.getUsername())
                .claim("purpose", PURPOSE)
                .claim("userId", user.getId())
                .claim("materialId", materialId)
                .claim("version", version != null ? version : 1)
                .issuedAt(now)
                .expiration(exp)
                .signWith(key)
                .compact();
    }

    public StreamTokenClaims validateStreamToken(String token, Long expectedMaterialId) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        String purpose = claims.get("purpose", String.class);
        Number matId = claims.get("materialId", Number.class);
        Number userId = claims.get("userId", Number.class);
        if (!PURPOSE.equals(purpose) || matId == null || userId == null) {
            throw new SecurityException("Invalid material stream token");
        }
        if (expectedMaterialId != null && !expectedMaterialId.equals(matId.longValue())) {
            throw new SecurityException("Stream token does not match requested material");
        }

        return new StreamTokenClaims(
                claims.getSubject(),
                userId.longValue(),
                matId.longValue()
        );
    }

    public record StreamTokenClaims(String username, Long userId, Long materialId) {}
}

