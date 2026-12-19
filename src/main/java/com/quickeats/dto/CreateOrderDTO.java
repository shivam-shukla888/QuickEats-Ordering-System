package com.quickeats.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public class CreateOrderDTO {
    
    private Long userId;
    
    @NotNull(message = "Restaurant ID is required")
    private Long restaurantId;
    
    @NotEmpty(message = "Order items cannot be empty")
    @Valid
    private List<OrderItemDTO> items;

    private String deliveryAddress;
    private String paymentMethod;
    private String couponCode;
    private Double expectedTotal;

    public String getCouponCode() { return couponCode; }
    public void setCouponCode(String code) { couponCode = code; }
    public Double getExpectedTotal() { return expectedTotal; }
    public void setExpectedTotal(Double total) { expectedTotal = total; }

    @jakarta.validation.constraints.DecimalMin("0")
    @jakarta.validation.constraints.DecimalMax("10000")
    private Double tipAmount = 0.0;
    private String instructions;

    public CreateOrderDTO() {}

    public CreateOrderDTO(Long restaurantId, List<OrderItemDTO> items) {
        this.restaurantId = restaurantId;
        this.items = items;
    }

    public CreateOrderDTO(Long userId, Long restaurantId, List<OrderItemDTO> items) {
        this.userId = userId;
        this.restaurantId = restaurantId;
        this.items = items;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getRestaurantId() {
        return restaurantId;
    }

    public void setRestaurantId(Long restaurantId) {
        this.restaurantId = restaurantId;
    }

    public List<OrderItemDTO> getItems() {
        return items;
    }

    public void setItems(List<OrderItemDTO> items) {
        this.items = items;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public void setDeliveryAddress(String deliveryAddress) {
        this.deliveryAddress = deliveryAddress;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public Double getTipAmount() {
        return tipAmount;
    }

    public void setTipAmount(Double tipAmount) {
        this.tipAmount = tipAmount;
    }

    public String getInstructions() {
        return instructions;
    }

    public void setInstructions(String instructions) {
        this.instructions = instructions;
    }
}
