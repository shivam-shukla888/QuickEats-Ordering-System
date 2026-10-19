package com.quickeats.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class StompRateLimitInterceptor implements ChannelInterceptor {

    private static final Logger logger = LoggerFactory.getLogger(StompRateLimitInterceptor.class);

    @Value("${stomp.rate-limit.connect:10}")
    private int connectLimit = 10;

    @Value("${stomp.rate-limit.send:60}")
    private int sendLimit = 60;

    @Value("${stomp.rate-limit.subscribe:30}")
    private int subscribeLimit = 30;

    @Autowired(required = false)
    private StringRedisTemplate redisTemplate;

    private final Map<String, RateCounter> inMemoryStore = new ConcurrentHashMap<>();

    private static class RateCounter {
        final long resetTimeMs;
        final AtomicInteger count;

        RateCounter(long windowMs) {
            this.resetTimeMs = System.currentTimeMillis() + windowMs;
            this.count = new AtomicInteger(1);
        }
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        StompCommand command = accessor.getCommand();
        if (command == StompCommand.CONNECT || command == StompCommand.SEND || command == StompCommand.SUBSCRIBE) {
            Principal user = accessor.getUser();
            String clientId = (user != null && user.getName() != null) ? user.getName() : accessor.getSessionId();
            if (clientId == null) {
                clientId = "anonymous";
            }

            int limit = getLimitForCommand(command);
            boolean allowed = checkRateLimit(clientId, command.name(), limit);

            if (!allowed) {
                logger.warn("STOMP rate limit exceeded for client '{}' on command '{}'", clientId, command);
                throw new IllegalArgumentException("STOMP Rate Limit Exceeded for command " + command);
            }
        }

        return message;
    }

    private int getLimitForCommand(StompCommand command) {
        switch (command) {
            case CONNECT: return connectLimit;
            case SUBSCRIBE: return subscribeLimit;
            case SEND: default: return sendLimit;
        }
    }

    private boolean checkRateLimit(String clientId, String commandName, int limit) {
        String key = "stomp:ratelimit:" + clientId + ":" + commandName;
        try {
            if (redisTemplate != null && redisTemplate.getConnectionFactory() != null) {
                Long current = redisTemplate.opsForValue().increment(key);
                if (current != null && current == 1) {
                    redisTemplate.expire(key, Duration.ofSeconds(60));
                }
                return current != null && current <= limit;
            }
        } catch (Exception e) {
            logger.debug("Redis rate limiting unavailable ({}); using in-memory fallback.", e.getMessage());
        }

        long now = System.currentTimeMillis();
        RateCounter counter = inMemoryStore.compute(key, (k, v) -> {
            if (v == null || v.resetTimeMs < now) {
                return new RateCounter(60000);
            }
            v.count.incrementAndGet();
            return v;
        });

        return counter.count.get() <= limit;
    }
}
