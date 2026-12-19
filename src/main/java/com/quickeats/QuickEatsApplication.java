package com.quickeats;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@SpringBootApplication
@EnableTransactionManagement
@org.springframework.scheduling.annotation.EnableScheduling
public class QuickEatsApplication {

    public static void main(String[] args) {
        SpringApplication.run(QuickEatsApplication.class, args);
    }

}
