package com.thefabri.controller;

import com.thefabri.model.Project;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/portfolio")
@CrossOrigin(origins = "*")
public class PortfolioController {

    private final List<Project> projects = Arrays.asList(
            Project.builder()
                    .id("courtyard-form")
                    .name("Courtyard Form")
                    .category("websites")
                    .categoryLabel("Website Development")
                    .tagline("Minimalist Architecture Portfolio")
                    .description("An editorial digital portfolio celebrating negative space and structure.")
                    .thumbnail("/assets/work.webp")
                    .year("2026")
                    .featured(true)
                    .build(),
            Project.builder()
                    .id("first-pour")
                    .name("First Pour Coffee")
                    .category("video")
                    .categoryLabel("AI Video Production")
                    .tagline("Sensory Micro-Film for Artisanal Roasters")
                    .description("Cinematic AI brand campaign capturing the morning espresso ritual.")
                    .thumbnail("/assets/portfolio/first-pour/thumbnail.webp")
                    .year("2026")
                    .featured(true)
                    .build(),
            Project.builder()
                    .id("the-interval")
                    .name("The Interval")
                    .category("branding")
                    .categoryLabel("Brand Identity")
                    .tagline("Kinetic Identity for Spatial Sound Studio")
                    .description("Responsive visual identity system built around acoustic vibrations.")
                    .thumbnail("/assets/portfolio/the-interval/thumbnail.webp")
                    .year("2026")
                    .featured(true)
                    .build(),
            Project.builder()
                    .id("good-to-go")
                    .name("Good to Go")
                    .category("uiux")
                    .categoryLabel("UI/UX Design")
                    .tagline("Modern Nutrition Product Experience")
                    .description("Vibrant e-commerce interface and interactive ingredient explorer.")
                    .thumbnail("/assets/portfolio/good-to-go/thumbnail.webp")
                    .year("2026")
                    .featured(false)
                    .build()
    );

    @GetMapping
    public ResponseEntity<Map<String, Object>> getProjects(@RequestParam(required = false) String category) {
        List<Project> result = projects;
        if (category != null && !category.equalsIgnoreCase("all")) {
            result = projects.stream()
                    .filter(p -> p.getCategory().equalsIgnoreCase(category))
                    .collect(Collectors.toList());
        }

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("count", result.size());
        response.put("data", result);

        return ResponseEntity.ok(response);
    }
}
