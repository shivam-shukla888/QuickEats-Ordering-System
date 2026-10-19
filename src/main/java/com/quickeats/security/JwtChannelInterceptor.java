package com.quickeats.security;

import com.quickeats.model.Order;
import com.quickeats.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.Optional;

@Component
public class JwtChannelInterceptor implements ChannelInterceptor {

    private static final Logger logger = LoggerFactory.getLogger(JwtChannelInterceptor.class);

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private StompSessionRegistry sessionRegistry;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            accessor = StompHeaderAccessor.wrap(message);
        }

        StompCommand command = accessor.getCommand();
        if (command == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(command)) {
            return handleConnect(message, accessor);
        } else if (StompCommand.SEND.equals(command) || StompCommand.SUBSCRIBE.equals(command)) {
            handleSendOrSubscribe(accessor, command);
        } else if (StompCommand.DISCONNECT.equals(command)) {
            if (accessor.getSessionId() != null) {
                sessionRegistry.unregisterSession(accessor.getSessionId());
            }
        }

        return message;
    }

    private Message<?> handleConnect(Message<?> message, StompHeaderAccessor accessor) {
        String authHeader = accessor.getFirstNativeHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            logger.warn("STOMP CONNECT rejected: missing or malformed Authorization header");
            throw new IllegalArgumentException("Missing or invalid Authorization header in STOMP CONNECT");
        }

        String token = authHeader.substring(7);
        try {
            String username = jwtUtil.getUsernameFromToken(token);
            if (username == null) {
                throw new IllegalArgumentException("Invalid JWT token: username missing");
            }

            UserDetails userDetails = userDetailsService.loadUserByUsername(username);
            if (!jwtUtil.validateToken(token)) {
                throw new IllegalArgumentException("Invalid or expired JWT token");
            }

            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    userDetails, null, userDetails.getAuthorities());

            StompHeaderAccessor mutableAccessor = StompHeaderAccessor.create(StompCommand.CONNECT);
            mutableAccessor.setSessionId(accessor.getSessionId());
            mutableAccessor.setUser(auth);
            if (accessor.toNativeHeaderMap() != null) {
                accessor.toNativeHeaderMap().forEach((k, v) -> {
                    for (String val : v) {
                        mutableAccessor.addNativeHeader(k, val);
                    }
                });
            }

            if (accessor.getSessionId() != null) {
                sessionRegistry.registerSession(username, accessor.getSessionId(), auth);
            }
            logger.info("STOMP CONNECT authenticated successfully for user: {}", username);
            Object payload = message.getPayload() != null ? message.getPayload() : new byte[0];
            return MessageBuilder.createMessage(payload, mutableAccessor.getMessageHeaders());
        } catch (Exception e) {
            logger.warn("STOMP CONNECT authentication failed: {}", e.getMessage());
            throw new IllegalArgumentException("STOMP authentication failed: " + e.getMessage(), e);
        }
    }

    private void handleSendOrSubscribe(StompHeaderAccessor accessor, StompCommand command) {
        Principal principal = accessor.getUser();
        if (principal == null) {
            logger.warn("Unauthenticated STOMP {} frame rejected", command);
            throw new IllegalArgumentException("Unauthenticated STOMP frame for " + command);
        }

        String destination = accessor.getDestination();
        if (destination == null) {
            return;
        }

        // Admin destination authorization
        if (destination.startsWith("/topic/admin") || destination.startsWith("/queue/admin") || destination.startsWith("/app/admin")) {
            boolean isAdmin = hasRole(principal, "ROLE_ADMIN") || hasRole(principal, "ADMIN");
            if (!isAdmin) {
                logger.warn("User {} denied access to admin destination: {}", principal.getName(), destination);
                throw new AccessDeniedException("Access denied: ADMIN role required for destination " + destination);
            }
        }

        // Order destination authorization
        if (destination.startsWith("/topic/orders/")) {
            String orderIdStr = destination.substring("/topic/orders/".length());
            try {
                Long orderId = Long.parseLong(orderIdStr);
                Optional<Order> orderOpt = orderRepository.findById(orderId);
                if (orderOpt.isPresent()) {
                    Order order = orderOpt.get();
                    boolean isAdmin = hasRole(principal, "ROLE_ADMIN") || hasRole(principal, "ADMIN");
                    boolean isOwner = order.getUser() != null && principal.getName().equalsIgnoreCase(order.getUser().getEmail());
                    boolean isRestaurantOwner = hasRole(principal, "ROLE_RESTAURANT_OWNER") || hasRole(principal, "RESTAURANT_OWNER");

                    if (!isAdmin && !isOwner && !isRestaurantOwner) {
                        logger.warn("User {} unauthorized for order #{} destination", principal.getName(), orderId);
                        throw new AccessDeniedException("Access denied to order destination " + destination);
                    }
                }
            } catch (NumberFormatException e) {
                logger.warn("Invalid order ID in destination: {}", destination);
                throw new IllegalArgumentException("Invalid order destination format: " + destination);
            }
        }

        // Private user queue authorization
        if (destination.startsWith("/user/") || destination.startsWith("/queue/")) {
            String userPrefix = "/user/" + principal.getName();
            if (destination.startsWith("/user/") && !destination.startsWith(userPrefix) && !hasRole(principal, "ROLE_ADMIN")) {
                logger.warn("User {} attempted to access private destination of another user: {}", principal.getName(), destination);
                throw new AccessDeniedException("Access denied to private queue " + destination);
            }
        }
    }

    private boolean hasRole(Principal principal, String role) {
        if (principal instanceof Authentication auth) {
            return auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equalsIgnoreCase(role));
        }
        return false;
    }
}
