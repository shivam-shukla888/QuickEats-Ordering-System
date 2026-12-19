package com.quickeats.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderPricingTest {
    @Test void thresholdAndRounding() {
        assertEquals(2498, OrderPricing.total(2000, "", 0));
        assertEquals(2200, OrderPricing.total(2001, null, 0));
        assertEquals(2198, OrderPricing.total(1999, "FREEDEL", 0));
    }

    @Test void discountsAndTips() {
        assertEquals(1472, OrderPricing.total(1499, "WELCOME50", 0));
        assertEquals(3147, OrderPricing.total(999, "QUICKEATS", 20));
        assertEquals(402, OrderPricing.total(9, "WELCOME50", 0));
        assertThrows(IllegalArgumentException.class, () -> OrderPricing.total(999, "INVALID", 0));
        assertThrows(IllegalArgumentException.class, () -> OrderPricing.total(999, null, -2));
    }
}
