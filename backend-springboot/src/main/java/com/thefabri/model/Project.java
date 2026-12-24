package com.thefabri.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Project {
    private String id;
    private String name;
    private String category;
    private String categoryLabel;
    private String tagline;
    private String description;
    private String thumbnail;
    private String liveUrl;
    private boolean featured;
}
