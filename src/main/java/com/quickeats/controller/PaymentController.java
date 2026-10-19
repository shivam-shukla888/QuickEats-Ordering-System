package com.quickeats.controller;

import com.quickeats.dto.PaymentResponseDTO;
import com.quickeats.dto.PaymentVerifyDTO;
import com.quickeats.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private com.quickeats.service.OrderService orderService;

    @Autowired
    private com.quickeats.service.UserService userService;

    @PostMapping("/create-order/{orderId}")
    public ResponseEntity<PaymentResponseDTO> createPaymentOrder(@PathVariable Long orderId) {
        verifyOrderOwnership(orderId);
        PaymentResponseDTO response = paymentService.createPaymentOrder(orderId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentResponseDTO> verifyPayment(@Valid @RequestBody PaymentVerifyDTO verifyDTO) {
        if (verifyDTO.getOrderId() != null) {
            verifyOrderOwnership(verifyDTO.getOrderId());
        }
        PaymentResponseDTO response = paymentService.verifyAndProcessPayment(verifyDTO);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/fail/{orderId}")
    public ResponseEntity<PaymentResponseDTO> handlePaymentFailure(
            @PathVariable Long orderId,
            @RequestBody(required = false) Map<String, String> body) {
        verifyOrderOwnership(orderId);
        String reason = body != null ? body.getOrDefault("reason", "Payment failed or cancelled by user") : "Payment failed";
        PaymentResponseDTO response = paymentService.handlePaymentFailure(orderId, reason);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<PaymentResponseDTO> getPaymentByOrderId(@PathVariable Long orderId) {
        verifyOrderOwnership(orderId);
        return ResponseEntity.ok(paymentService.getPaymentByOrderId(orderId));
    }

    private void verifyOrderOwnership(Long orderId) {
        org.springframework.security.core.Authentication auth =
                org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: User is not authenticated");
        }
        com.quickeats.model.User user = userService.getUserByEmail(auth.getName())
                .orElseThrow(() -> new com.quickeats.exception.ResourceNotFoundException("User not found: " + auth.getName()));

        boolean isAdmin = user.getRole() != null && "ADMIN".equalsIgnoreCase(user.getRole());
        if (isAdmin) return;

        com.quickeats.model.Order order = orderService.getOrderById(orderId)
                .orElseThrow(() -> new com.quickeats.exception.ResourceNotFoundException("Order not found with id: " + orderId));

        if (order.getUser() == null || !order.getUser().getId().equals(user.getId())) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: You can only access payment records for your own orders");
        }
    }

    @Autowired
    private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    @org.springframework.beans.factory.annotation.Value("${razorpay.webhook.secret:placeholderWebhookSecret}")
    private String webhookSecret;

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> razorpayWebhook(
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signatureHeader,
            @RequestBody String rawPayload) {
        try {
            boolean isConfiguredSecret = webhookSecret != null 
                    && !webhookSecret.trim().isEmpty() 
                    && !"placeholderWebhookSecret".equalsIgnoreCase(webhookSecret.trim());
            
            if (isConfiguredSecret) {
                if (signatureHeader == null || signatureHeader.trim().isEmpty() ||
                        !paymentService.verifySignatureHmacSha256(rawPayload, signatureHeader, webhookSecret)) {
                    return ResponseEntity.status(org.springframework.http.HttpStatus.UNAUTHORIZED)
                            .body(Map.of("error", "Invalid or missing X-Razorpay-Signature"));
                }
            }

            Map<String, Object> payload = objectMapper.readValue(rawPayload, Map.class);
            String event = (String) payload.get("event");
            if ("payment.captured".equals(event) || "order.paid".equals(event)) {
                Map<String, Object> payloadData = (Map<String, Object>) payload.get("payload");
                if (payloadData != null) {
                    Map<String, Object> paymentObj = (Map<String, Object>) payloadData.get("payment");
                    if (paymentObj != null) {
                        Map<String, Object> entity = (Map<String, Object>) paymentObj.get("entity");
                        if (entity != null) {
                            String rzpOrderId = (String) entity.get("order_id");
                            String rzpPaymentId = (String) entity.get("id");
                            PaymentVerifyDTO verifyDTO = new PaymentVerifyDTO();
                            verifyDTO.setRazorpayOrderId(rzpOrderId);
                            verifyDTO.setRazorpayPaymentId(rzpPaymentId);
                            paymentService.verifyAndProcessPayment(verifyDTO);
                        }
                    }
                }
            }
            return ResponseEntity.ok(Map.of("status", "webhook_processed"));
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of("status", "processed_with_notice", "message", e.getMessage()));
        }
    }
}
