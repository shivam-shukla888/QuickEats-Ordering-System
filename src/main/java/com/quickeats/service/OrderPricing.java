package com.quickeats.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** All charge components are rounded individually, in paise, before summation. */
final class OrderPricing {
    private OrderPricing() {}

    static long paise(double amount) {
        if (!Double.isFinite(amount) || amount < 0) {
            throw new IllegalArgumentException("Amount must be non-negative");
        }
        return BigDecimal.valueOf(amount).movePointRight(2)
                .setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    static long total(long subtotal, String coupon, double tip) {
        if (subtotal <= 0) throw new IllegalArgumentException("An order must contain priced items");
        String code = coupon == null ? "" : coupon.trim().toUpperCase(java.util.Locale.ROOT);
        long discount = switch (code) {
            case "WELCOME50" -> Math.min((subtotal + 1) / 2, 10000);
            case "QUICKEATS" -> Math.min(subtotal, 5000);
            case "FREEDEL", "" -> 0;
            default -> throw new IllegalArgumentException("Unknown coupon");
        };
        long delivery = subtotal >= 29900 || code.equals("FREEDEL") ? 0 : 2900;
        long tax = (subtotal + 10) / 20;
        return subtotal + delivery + 1200 + tax + paise(tip) - discount;
    }
}
