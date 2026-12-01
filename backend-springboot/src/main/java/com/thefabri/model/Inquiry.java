package com.thefabri.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "inquiries")
public class Inquiry {
    @Id
    private String id;

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    private String company;

    @NotBlank(message = "Service must be selected")
    private String service;

    private String budget;

    @NotBlank(message = "Description cannot be empty")
    private String description;

    @Builder.Default
    private String status = "new";

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
