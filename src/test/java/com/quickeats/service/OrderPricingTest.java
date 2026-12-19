package com.quickeats.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderPricingTest {
    @Test void thresholdAndRounding() {
        assertEquals(35494, OrderPricing.total(29899, "", 0));
        assertEquals(32595, OrderPricing.total(29900, null, 0));
        assertEquals(11595, OrderPricing.total(9900, "FREEDEL", 0));
    }

    @Test void discountsAndTips() {
        assertEquals(25745, OrderPricing.total(32900, "WELCOME50", 0));
        assertEquals(11495, OrderPricing.total(9900, "QUICKEATS", 20));
        assertEquals(4104, OrderPricing.total(9, "WELCOME50", 0));
        assertThrows(IllegalArgumentException.class, () -> OrderPricing.total(999, "INVALID", 0));
        assertThrows(IllegalArgumentException.class, () -> OrderPricing.total(999, null, -2));
    }
}
