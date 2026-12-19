package com.quickeats.service;

import com.quickeats.dto.PaymentResponseDTO;
import com.quickeats.dto.PaymentVerifyDTO;
import com.quickeats.exception.ResourceNotFoundException;
import com.quickeats.model.Order;
import com.quickeats.model.Payment;
import com.quickeats.repository.OrderRepository;
import com.quickeats.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class PaymentService {

    private static final Logger logger = LoggerFactory.getLogger(PaymentService.class);

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderService orderService;

    @Value("${razorpay.key.id:rzp_test_placeholderKeyId}")
    private String razorpayKeyId;

    private void requireCustomer(Order order) {
        var principal = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        if (principal == null || !principal.isAuthenticated()
                || !order.getUser().getEmail().equalsIgnoreCase(principal.getName())) {
            throw new org.springframework.security.access.AccessDeniedException("Order not available");
        }
    }

    @Transactional
    public PaymentResponseDTO createPaymentOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        requireCustomer(order);
        Optional<Payment> existingOpt = paymentRepository.findByOrderId(orderId);
        if (existingOpt.isPresent()) {
            Payment existing = existingOpt.get();
            if ("SUCCESS".equalsIgnoreCase(existing.getStatus())) {
                return PaymentResponseDTO.fromEntity(existing, razorpayKeyId);
            }
        }

        // Generate test-mode Razorpay order ID
        String razorpayOrderId = "order_rzp_" + orderId + "_" + System.currentTimeMillis();
        Double amountInINR = order.getTotalAmount() != null ? order.getTotalAmount() : 0.0;

        Payment payment = existingOpt.orElseGet(() -> new Payment(order, razorpayOrderId, amountInINR, "INR"));
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setAmount(amountInINR);
        payment.setStatus("PENDING");

        Payment saved = paymentRepository.save(payment);
        logger.info("Created Razorpay payment order {} for Order #{}", razorpayOrderId, orderId);

        return PaymentResponseDTO.fromEntity(saved, razorpayKeyId);
    }

    @Transactional
    public PaymentResponseDTO verifyAndProcessPayment(PaymentVerifyDTO verifyDTO) {
        Payment payment = paymentRepository.findByRazorpayOrderId(verifyDTO.getRazorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Demo payment not found"));
        requireCustomer(payment.getOrder());
        if (!payment.getOrder().getId().equals(verifyDTO.getOrderId())
                || !verifyDTO.getRazorpayPaymentId().startsWith("demo_")) {
            throw new IllegalArgumentException("Only matching demo payment references are accepted");
        }
        if ("SUCCESS".equals(payment.getStatus())) {
            return PaymentResponseDTO.fromEntity(payment, razorpayKeyId);
        }
        if (!"PENDING".equals(payment.getStatus()) || !"PENDING".equals(payment.getOrder().getStatus())) {
            throw new IllegalArgumentException("This order is no longer awaiting payment");
        }
        payment.setRazorpayPaymentId(verifyDTO.getRazorpayPaymentId());
        payment.setStatus("SUCCESS");

        Payment savedPayment = paymentRepository.save(payment);
        Order order = savedPayment.getOrder();

        // Move order from PENDING to CONFIRMED and broadcast WebSocket status
        orderService.updateOrderStatus(order.getId(), "CONFIRMED");
        logger.info("Payment SUCCESS for Order #{}. Order status updated to CONFIRMED.", order.getId());

        return PaymentResponseDTO.fromEntity(savedPayment, razorpayKeyId);
    }

    @Transactional
    public PaymentResponseDTO handlePaymentFailure(Long orderId, String reason) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found for order id: " + orderId));

        requireCustomer(payment.getOrder());
        if (!"PENDING".equals(payment.getStatus()) || !"PENDING".equals(payment.getOrder().getStatus())) {
            throw new IllegalArgumentException("This order is no longer awaiting payment");
        }
        payment.setStatus("FAILED");
        Payment saved = paymentRepository.save(payment);

        // Move order status to PAYMENT_FAILED
        orderService.updateOrderStatus(orderId, "PAYMENT_FAILED");
        logger.warn("Payment FAILED for Order #{}: {}. Order status updated to PAYMENT_FAILED.", orderId, reason);

        return PaymentResponseDTO.fromEntity(saved, razorpayKeyId);
    }

    @Transactional(readOnly = true)
    public PaymentResponseDTO getPaymentByOrderId(Long orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found for order id: " + orderId));
        requireCustomer(payment.getOrder());
        return PaymentResponseDTO.fromEntity(payment, razorpayKeyId);
    }
}
