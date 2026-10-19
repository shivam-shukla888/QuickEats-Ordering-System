package com.quickeats.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class StompSessionRegistry {

    private static final Logger logger = LoggerFactory.getLogger(StompSessionRegistry.class);

    private final ConcurrentHashMap<String, Set<String>> userToSessions = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, String> sessionToUser = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Principal> sessionToPrincipal = new ConcurrentHashMap<>();

    public void registerSession(String userId, String sessionId, Principal principal) {
        if (userId == null || sessionId == null) return;
        userToSessions.computeIfAbsent(userId, k -> ConcurrentHashMap.newKeySet()).add(sessionId);
        sessionToUser.put(sessionId, userId);
        if (principal != null) {
            sessionToPrincipal.put(sessionId, principal);
        }
        logger.debug("Registered STOMP session {} for user {}", sessionId, userId);
    }

    public void unregisterSession(String sessionId) {
        if (sessionId == null) return;
        String userId = sessionToUser.remove(sessionId);
        sessionToPrincipal.remove(sessionId);
        if (userId != null) {
            Set<String> sessions = userToSessions.get(userId);
            if (sessions != null) {
                sessions.remove(sessionId);
                if (sessions.isEmpty()) {
                    userToSessions.remove(userId);
                }
            }
        }
        logger.debug("Unregistered STOMP session {}", sessionId);
    }

    public Set<String> getSessionsForUser(String userId) {
        if (userId == null) return Collections.emptySet();
        Set<String> sessions = userToSessions.get(userId);
        return sessions != null ? Collections.unmodifiableSet(sessions) : Collections.emptySet();
    }

    public Principal getPrincipalForSession(String sessionId) {
        return sessionToPrincipal.get(sessionId);
    }

    public String getUserBySession(String sessionId) {
        return sessionToUser.get(sessionId);
    }

    public int getActiveSessionCount() {
        return sessionToUser.size();
    }
}
