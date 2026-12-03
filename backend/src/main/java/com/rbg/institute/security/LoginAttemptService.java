package com.rbg.institute.security;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe in-memory rate-limiter and failed login attempt tracker.
 * Protects authentication endpoints against automated brute-force attacks.
 */
@Service
public class LoginAttemptService {

    public static final int MAX_ATTEMPTS = 5;
    public static final long LOCK_TIME_DURATION_MS = 15 * 60 * 1000; // 15 minutes

    private static class AttemptInfo {
        int attempts;
        long lastAttemptTimestamp;

        AttemptInfo(int attempts, long lastAttemptTimestamp) {
            this.attempts = attempts;
            this.lastAttemptTimestamp = lastAttemptTimestamp;
        }
    }

    private final Map<String, AttemptInfo> attemptsCache = new ConcurrentHashMap<>();

    public void loginSucceeded(String key) {
        if (key != null) {
            attemptsCache.remove(key.toLowerCase().trim());
        }
    }

    public void loginFailed(String key) {
        if (key == null) return;
        String normalizedKey = key.toLowerCase().trim();
        long now = System.currentTimeMillis();

        attemptsCache.compute(normalizedKey, (k, info) -> {
            if (info == null) {
                return new AttemptInfo(1, now);
            }
            // If previous lockout duration expired, reset counter
            if (now - info.lastAttemptTimestamp > LOCK_TIME_DURATION_MS) {
                return new AttemptInfo(1, now);
            }
            return new AttemptInfo(info.attempts + 1, now);
        });
    }

    public boolean isBlocked(String key) {
        if (key == null) return false;
        String normalizedKey = key.toLowerCase().trim();
        AttemptInfo info = attemptsCache.get(normalizedKey);
        if (info == null) return false;

        long now = System.currentTimeMillis();
        if (now - info.lastAttemptTimestamp > LOCK_TIME_DURATION_MS) {
            attemptsCache.remove(normalizedKey);
            return false;
        }

        return info.attempts >= MAX_ATTEMPTS;
    }

    public int getAttempts(String key) {
        if (key == null) return 0;
        AttemptInfo info = attemptsCache.get(key.toLowerCase().trim());
        return info != null ? info.attempts : 0;
    }

    public void reset() {
        attemptsCache.clear();
    }
}
