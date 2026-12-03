package com.rbg.institute.config;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Production In-Memory Caching Configuration for RBG Technologies SMS.
 * Uses lightweight ConcurrentMapCacheManager without external dependencies (no Redis/Memcached).
 * Strictly caches slow-changing reference data (System Settings and Courses).
 * Financial ledgers and attendance records are strictly excluded from caching.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager() {
        return new ConcurrentMapCacheManager("systemSettings", "courses");
    }
}
