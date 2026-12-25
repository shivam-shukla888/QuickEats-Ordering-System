package com.quickeats.config;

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
public class DemoCatalog implements CommandLineRunner {
    private record Place(long id, String name, String address, String cuisineType) {}
    private record Dish(long id, long restaurantId, String itemName, double price, String description,
                        boolean isVeg, SpiceLevel spiceLevel, String tags) {}
    private record Catalog(List<Place> restaurants, List<Dish> dishes) {}

    private final RestaurantRepository restaurants;
    private final MenuRepository menu;
    private final ObjectMapper mapper;

    public DemoCatalog(RestaurantRepository restaurants, MenuRepository menu, ObjectMapper mapper) {
        this.restaurants = restaurants;
        this.menu = menu;
        this.mapper = mapper;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void run(String... args) throws Exception {
        if (restaurants.count() != 0 || menu.count() != 0) return;
        try (var stream = new ClassPathResource("quickeats-catalog.json").getInputStream()) {
            var catalog = mapper.readValue(stream, Catalog.class);
            var places = new HashMap<Long, Restaurant>();
            for (Place p : catalog.restaurants()) {
                var place = new Restaurant(p.name(), p.address(), p.cuisineType());
                restaurants.save(place);
                places.put(p.id(), place);
            }
            for (Dish d : catalog.dishes()) {
                var place = places.get(d.restaurantId());
                if (place == null) throw new IllegalStateException("No restaurant for dish " + d.id());
                menu.save(new Menu(place, d.itemName(), d.price(), d.description(), d.isVeg(), d.spiceLevel(), d.tags()));
            }
        }
    }
}
