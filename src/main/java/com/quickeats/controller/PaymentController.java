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

    @PostMapping("/create-order/{orderId}")
    public ResponseEntity<PaymentResponseDTO> createPaymentOrder(@PathVariable Long orderId) {
        PaymentResponseDTO response = paymentService.createPaymentOrder(orderId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentResponseDTO> verifyPayment(@Valid @RequestBody PaymentVerifyDTO verifyDTO) {
        PaymentResponseDTO response = paymentService.verifyAndProcessPayment(verifyDTO);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/fail/{orderId}")
    public ResponseEntity<PaymentResponseDTO> handlePaymentFailure(
            @PathVariable Long orderId,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.getOrDefault("reason", "Payment failed or cancelled by user") : "Payment failed";
        PaymentResponseDTO response = paymentService.handlePaymentFailure(orderId, reason);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<PaymentResponseDTO> getPaymentByOrderId(@PathVariable Long orderId) {
        return ResponseEntity.ok(paymentService.getPaymentByOrderId(orderId));
    }
}
