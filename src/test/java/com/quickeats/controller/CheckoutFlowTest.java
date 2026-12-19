package com.quickeats.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.quickeats.model.Menu;
import com.quickeats.model.Restaurant;
import com.quickeats.repository.MenuRepository;
import com.quickeats.repository.RestaurantRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:checkout;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class CheckoutFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired RestaurantRepository restaurants;
    @Autowired MenuRepository menus;

    @Test void catalogueIncludesNewDishesAndPrices() throws Exception {
        mvc.perform(get("/api/restaurants/catalogue"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.menu[?(@.itemName == 'Butter Chicken')].price").value(org.hamcrest.Matchers.hasItem(329.0)))
                .andExpect(jsonPath("$.menu[?(@.itemName == 'Masala Dosa')].price").value(org.hamcrest.Matchers.hasItem(139.0)));
    }

    @Test void supportsOldAndNewSortFormats() throws Exception {
        for (String sort : List.of("id,asc", "id")) {
            mvc.perform(get("/api/restaurants").param("sort", sort).param("direction","asc"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.content").isArray());
        }
        mvc.perform(get("/api/restaurants").param("sort","unknown")).andExpect(status().isBadRequest());
    }

    @Test void fullDemoCheckout() throws Exception {
        Restaurant restaurant = restaurants.save(new Restaurant("Cafe","Delhi","Indian"));
        Menu item = menus.save(new Menu(restaurant,"Dal",329.00,"Lunch"));
        var customer = Map.of("email","checkout@example.invalid","name","Demo","role","CUSTOMER","password","LocalDemo800");
        JsonNode auth = mapper.readTree(mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsBytes(customer))).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsByteArray());
        String bearer = "Bearer " + auth.path("accessToken").asText();
        var body = Map.of("restaurantId",restaurant.getId(),"paymentMethod","UPI",
                "couponCode","WELCOME50","expectedTotal",257.45,"items", List.of(Map.of(
                "menuId",item.getId(),"price",329.00,"quantity",1,"itemName","Dal")));
        JsonNode order = mapper.readTree(mvc.perform(post("/api/orders").header("Authorization",bearer)
                .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsBytes(body)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.totalAmount").value(257.45))
                .andReturn().getResponse().getContentAsByteArray());
        long id = order.path("id").asLong();
        JsonNode payment = mapper.readTree(mvc.perform(post("/api/payments/create-order/{id}",id)
                .header("Authorization",bearer)).andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(257.45)).andReturn().getResponse().getContentAsByteArray());
        var verification = Map.of("orderId",id,"razorpayOrderId",payment.path("razorpayOrderId").asText(),
                "razorpayPaymentId","demo_checkout");
        mvc.perform(post("/api/payments/verify").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsBytes(verification))).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"));
        mvc.perform(get("/api/orders/my-orders").header("Authorization",bearer))
                .andExpect(jsonPath("$.content[0].items[0].itemName").value("Dal"));
        mvc.perform(put("/api/orders/{id}/cancel",id).header("Authorization",bearer))
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }
}
