package com.quickeats.service;

import com.quickeats.dto.PaymentResponseDTO;
import com.quickeats.dto.PaymentVerifyDTO;
import com.quickeats.exception.ResourceNotFoundException;
import com.quickeats.model.Order;
import com.quickeats.model.Payment;
import com.quickeats.model.Restaurant;
import com.quickeats.model.User;
import com.quickeats.repository.OrderRepository;
import com.quickeats.repository.PaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderService orderService;

    @InjectMocks
    private PaymentService paymentService;

    private Order sampleOrder;
    private Payment samplePayment;
    private static final String TEST_KEY_ID = "rzp_test_secretKeyId";
    private static final String TEST_KEY_SECRET = "superSecretKey123";

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(paymentService, "razorpayKeyId", TEST_KEY_ID);
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", TEST_KEY_SECRET);

        User user = new User("Customer", "customer@example.com", "pass", "CUSTOMER");
        user.setId(1L);

        Restaurant restaurant = new Restaurant("Curry House", "Street 1", "Indian");
        restaurant.setId(2L);

        sampleOrder = new Order(user, restaurant, 450.0, "[]");
        sampleOrder.setId(10L);

        samplePayment = new Payment(sampleOrder, "order_rzp_10_12345", 450.0, "INR");
        samplePayment.setId(100L);
        samplePayment.setStatus("PENDING");
    }

    private String calculateHmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder hexString = new StringBuilder();
        for (byte b : hash) {
            String hex = Integer.toHexString(0xff & b);
            if (hex.length() == 1) hexString.append('0');
            hexString.append(hex);
        }
        return hexString.toString();
    }

    @Test
    void createPaymentOrder_Success() {
        when(orderRepository.findById(10L)).thenReturn(Optional.of(sampleOrder));
        when(paymentRepository.findByOrderId(10L)).thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentResponseDTO response = paymentService.createPaymentOrder(10L);

        assertNotNull(response);
        assertEquals(450.0, response.getAmount());
        assertEquals("INR", response.getCurrency());
        assertEquals("PENDING", response.getStatus());
        assertEquals(TEST_KEY_ID, response.getKeyId());
        assertTrue(response.getRazorpayOrderId().startsWith("order_rzp_10_"));
        verify(paymentRepository, times(1)).save(any(Payment.class));
    }

    @Test
    void createPaymentOrder_OrderNotFound_ThrowsException() {
        when(orderRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> paymentService.createPaymentOrder(99L));
    }

    @Test
    void createPaymentOrder_AlreadySuccess_ReturnsExistingWithoutRecreating() {
        samplePayment.setStatus("SUCCESS");
        when(orderRepository.findById(10L)).thenReturn(Optional.of(sampleOrder));
        when(paymentRepository.findByOrderId(10L)).thenReturn(Optional.of(samplePayment));

        PaymentResponseDTO response = paymentService.createPaymentOrder(10L);

        assertNotNull(response);
        assertEquals("SUCCESS", response.getStatus());
        verify(paymentRepository, never()).save(any(Payment.class));
    }

    @Test
    void verifyAndProcessPayment_ValidHmacSignature_SuccessAndConfirmsOrder() throws Exception {
        String rzpOrderId = samplePayment.getRazorpayOrderId();
        String rzpPaymentId = "pay_rzp_payment_999";
        String validSignature = calculateHmacSha256(rzpOrderId + "|" + rzpPaymentId, TEST_KEY_SECRET);

        PaymentVerifyDTO verifyDTO = new PaymentVerifyDTO();
        verifyDTO.setOrderId(10L);
        verifyDTO.setRazorpayOrderId(rzpOrderId);
        verifyDTO.setRazorpayPaymentId(rzpPaymentId);
        verifyDTO.setRazorpaySignature(validSignature);

        when(paymentRepository.findByRazorpayOrderId(rzpOrderId)).thenReturn(Optional.of(samplePayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentResponseDTO response = paymentService.verifyAndProcessPayment(verifyDTO);

        assertNotNull(response);
        assertEquals("SUCCESS", response.getStatus());
        assertEquals(rzpPaymentId, response.getRazorpayPaymentId());
        verify(orderService, times(1)).updateOrderStatus(10L, "CONFIRMED");
    }

    @Test
    void verifyAndProcessPayment_InvalidHmacSignature_ThrowsException() {
        String rzpOrderId = samplePayment.getRazorpayOrderId();
        String rzpPaymentId = "pay_rzp_payment_999";
        String invalidSignature = "invalid_tampered_signature_hex";

        PaymentVerifyDTO verifyDTO = new PaymentVerifyDTO();
        verifyDTO.setOrderId(10L);
        verifyDTO.setRazorpayOrderId(rzpOrderId);
        verifyDTO.setRazorpayPaymentId(rzpPaymentId);
        verifyDTO.setRazorpaySignature(invalidSignature);

        when(paymentRepository.findByRazorpayOrderId(rzpOrderId)).thenReturn(Optional.of(samplePayment));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> paymentService.verifyAndProcessPayment(verifyDTO));
        assertTrue(ex.getMessage().contains("Invalid cryptographic payment signature"));
        verify(orderService, never()).updateOrderStatus(any(), any());
    }

    @Test
    void verifyAndProcessPayment_AlreadySuccess_Idempotent() {
        samplePayment.setStatus("SUCCESS");
        PaymentVerifyDTO verifyDTO = new PaymentVerifyDTO();
        verifyDTO.setRazorpayOrderId(samplePayment.getRazorpayOrderId());

        when(paymentRepository.findByRazorpayOrderId(samplePayment.getRazorpayOrderId())).thenReturn(Optional.of(samplePayment));

        PaymentResponseDTO response = paymentService.verifyAndProcessPayment(verifyDTO);

        assertNotNull(response);
        assertEquals("SUCCESS", response.getStatus());
        verify(orderService, never()).updateOrderStatus(any(), any());
    }

    @Test
    void verifyAndProcessPayment_NotFound_ThrowsException() {
        PaymentVerifyDTO verifyDTO = new PaymentVerifyDTO();
        verifyDTO.setOrderId(999L);

        when(paymentRepository.findByOrderId(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> paymentService.verifyAndProcessPayment(verifyDTO));
    }

    @Test
    void handlePaymentFailure_Success() {
        when(paymentRepository.findByOrderId(10L)).thenReturn(Optional.of(samplePayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentResponseDTO response = paymentService.handlePaymentFailure(10L, "User cancelled on checkout");

        assertNotNull(response);
        assertEquals("FAILED", response.getStatus());
        verify(orderService, times(1)).updateOrderStatus(10L, "PAYMENT_FAILED");
    }

    @Test
    void getPaymentByOrderId_Success() {
        when(paymentRepository.findByOrderId(10L)).thenReturn(Optional.of(samplePayment));

        PaymentResponseDTO response = paymentService.getPaymentByOrderId(10L);

        assertNotNull(response);
        assertEquals(450.0, response.getAmount());
    }
}
