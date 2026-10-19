package com.quickeats.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

@Component
public class RedisRevocationPublisher {

    private static final Logger logger = LoggerFactory.getLogger(RedisRevocationPublisher.class);
    public static final String REVOCATION_CHANNEL = "quickeats:user-revocation";

    @Autowired(required = false)
    private StringRedisTemplate redisTemplate;

    public void publishUserRevocation(String userId) {
        if (userId == null || userId.isBlank()) return;
        String jsonPayload = String.format("{\"userId\":\"%s\",\"timestamp\":%d}", userId, System.currentTimeMillis());
        try {
            if (redisTemplate != null && redisTemplate.getConnectionFactory() != null) {
                redisTemplate.convertAndSend(REVOCATION_CHANNEL, jsonPayload);
                logger.info("Published Redis session revocation event for user {}", userId);
            } else {
                logger.warn("Redis template not configured; skipped Pub/Sub revocation message for user {}", userId);
            }
        } catch (Exception e) {
            logger.warn("Failed to publish Redis revocation event for user {} (Redis error): {}", userId, e.getMessage());
        }
    }
}
