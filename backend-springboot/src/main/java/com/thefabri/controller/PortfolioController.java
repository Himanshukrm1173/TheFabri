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
                    .id("shri-krishna-high-school")
                    .name("+2 Shri Krishna High School, Chewara")
                    .category("websites")
                    .categoryLabel("School website")
                    .description("Students and families can check school notices, find the syllabus and explore the labs.")
                    .liveUrl("https://srikrishnahschewara.school.in/#home")
                    .thumbnail("/assets/school-cover.svg")
                    .featured(true)
                    .build(),
            Project.builder()
                    .id("peblo")
                    .name("Peblo")
                    .category("websites")
                    .categoryLabel("Learning platform")
                    .description("Children can explore stories, watch learning videos and practise with games and quizzes.")
                    .liveUrl("https://peblo.online/")
                    .thumbnail("/assets/peblo-cover.svg")
                    .featured(true)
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
