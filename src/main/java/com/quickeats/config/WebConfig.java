package com.quickeats.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web-layer CORS configuration as an additional safety net.
 * Works alongside SecurityConfig's CorsFilter for defense in depth.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @org.springframework.beans.factory.annotation.Value("${cors.allowed-origins:}")
    private String allowedOrigins;

    static java.util.List<String> origins(String configured) {
        return java.util.stream.Stream.concat(java.util.Arrays.stream(configured.split(",")),
                java.util.stream.Stream.of("http://localhost:5173", "http://localhost:3000",
                        "https://quickeats-sandy.vercel.app",
                        "https://quickeats--magical-kashata-b5db0b.netlify.app"))
                .map(String::trim).filter(value -> !value.isBlank()).distinct().toList();
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins(origins(allowedOrigins).toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .allowedHeaders("*")
                .exposedHeaders("Authorization", "Content-Type")
                .allowCredentials(true)
                .maxAge(3600);
    }
}
