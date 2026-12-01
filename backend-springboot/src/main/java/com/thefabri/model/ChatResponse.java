package com.thefabri.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {
    private boolean success;
    private String reply;
    private ActionPrompt action;
    private String timestamp;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ActionPrompt {
        private String label;
        private String serviceName;
    }
}
