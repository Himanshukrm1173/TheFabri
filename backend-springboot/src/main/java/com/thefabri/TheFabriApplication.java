package com.thefabri;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TheFabriApplication {
    public static void main(String[] args) {
        SpringApplication.run(TheFabriApplication.class, args);
        System.out.println("✦ THE FABRI Spring Boot Backend is active on port 8080");
    }
}
