package com.quickeats.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import java.util.Set;

@Component
public class RedisRevocationSubscriber implements MessageListener {

    private static final Logger logger = LoggerFactory.getLogger(RedisRevocationSubscriber.class);

    @Autowired
    private StompSessionRegistry sessionRegistry;

    @Autowired
    private RedisRevocationPublisher revocationPublisher;

    @Autowired(required = false)
    private RedisMessageListenerContainer listenerContainer;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        if (listenerContainer != null) {
            try {
                listenerContainer.addMessageListener(this, new ChannelTopic(RedisRevocationPublisher.REVOCATION_CHANNEL));
                logger.info("Subscribed to Redis user revocation channel '{}'", RedisRevocationPublisher.REVOCATION_CHANNEL);
            } catch (Exception e) {
                logger.warn("Failed to register Redis revocation message listener: {}", e.getMessage());
            }
        }
    }

    public void revokeUser(String userId) {
        if (userId == null) return;
        logger.info("Initiating full distributed revocation for user {}", userId);
        revokeUserLocalOnly(userId);
        revocationPublisher.publishUserRevocation(userId);
    }

    public void revokeUserLocalOnly(String userId) {
        if (userId == null) return;
        Set<String> sessions = sessionRegistry.getSessionsForUser(userId);
        if (sessions.isEmpty()) {
            logger.debug("No active local sessions found for user {}", userId);
            return;
        }
        logger.info("Disconnecting local sessions {} for revoked user {}", sessions, userId);
        for (String sessionId : sessions.toArray(new String[0])) {
            sessionRegistry.unregisterSession(sessionId);
        }
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            String body = new String(message.getBody());
            JsonNode node = objectMapper.readTree(body);
            if (node.has("userId")) {
                String userId = node.get("userId").asText();
                logger.info("Received remote Redis user revocation event for user {}", userId);
                revokeUserLocalOnly(userId);
            }
        } catch (Exception e) {
            logger.warn("Received malformed Redis revocation event; ignoring safely: {}", e.getMessage());
        }
    }
}
