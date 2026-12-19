package com.quickeats;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.quickeats.model.Menu;
import com.quickeats.model.Restaurant;
import com.quickeats.model.SpiceLevel;
import com.quickeats.repository.MenuRepository;
import com.quickeats.repository.RestaurantRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;

@Component
public class DemoCatalogue implements CommandLineRunner {
    record Kitchen(int id, String name, String address, String cuisineType) {}
    record Dish(int restaurantId, String itemName, double price, String description,
                boolean isVeg, SpiceLevel spiceLevel, String tags) {}
    record Catalogue(List<Kitchen> restaurants, List<Dish> menu) {}

    private final RestaurantRepository restaurants;
    private final MenuRepository menus;
    private final ObjectMapper mapper;

    public DemoCatalogue(RestaurantRepository restaurants, MenuRepository menus, ObjectMapper mapper) {
        this.restaurants = restaurants;
        this.menus = menus;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (restaurants.count() != 0) return;
        // The browser preview and an empty demo database start with identical prices.
        try (var input = new ClassPathResource("preview.json").getInputStream()) {
            Catalogue data = mapper.readValue(input, Catalogue.class);
            var kitchens = new HashMap<Integer, Restaurant>();
            for (Kitchen r : data.restaurants()) {
                kitchens.put(r.id(), restaurants.save(new Restaurant(r.name(), r.address(), r.cuisineType())));
            }
            for (Dish m : data.menu()) {
                menus.save(new Menu(kitchens.get(m.restaurantId()), m.itemName(), m.price(),
                        m.description(), m.isVeg(), m.spiceLevel(), m.tags()));
            }
            System.out.println("Data seeded with " + data.menu().size() + " dishes");
        }
    }
}
