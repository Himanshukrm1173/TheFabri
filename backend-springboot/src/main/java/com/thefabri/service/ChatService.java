package com.thefabri.service;

import com.thefabri.model.ChatResponse;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class ChatService {

    public ChatResponse processQuery(String message) {
        if (message == null || message.trim().isEmpty()) {
            return ChatResponse.builder()
                    .success(false)
                    .reply("Please provide a question about The Fabri.")
                    .build();
        }

        String query = message.toLowerCase();
        String reply;
        ChatResponse.ActionPrompt action = null;

        boolean website = query.contains("website") || query.matches(".*\\bsites?\\b.*");
        boolean video = query.contains("video") || query.contains("film") || query.equals("ai");
        if (query.contains("cost") || query.contains("price")) {
            reply = "Choose a package that fits your goals. Tell us what you need, and we'll prepare a personalized quote with a clear scope and timeline.";
            action = new ChatResponse.ActionPrompt("Book Website Project", "Website Development");
        } else if (website && !video) {
            reply = "A simple website typically takes 1 week and a custom website takes 1–2 weeks.";
            action = new ChatResponse.ActionPrompt("Enquire About a Website", "Websites & Web Apps");
        } else if (video && !website) {
            reply = "We typically deliver a 60-second AI video within 1 week. Tell us what you need for a personalized quote with a clear scope and timeline.";
            action = new ChatResponse.ActionPrompt("Enquire About AI Videos", "AI Videos");
        } else if (query.contains("timeline") || query.contains("turnaround") || query.contains("how long") || query.contains("delivery") || (website && video)) {
            reply = "We typically deliver AI videos within 1 week. A simple website takes 1 week and a custom website takes 1–2 weeks.";
        } else if (query.contains("start") || query.contains("contact") || query.contains("hire") || query.contains("talk")) {
            reply = "You can submit your project parameters directly in our inquiry form or send a message to our creative director on WhatsApp for immediate scope discussion.";
            action = new ChatResponse.ActionPrompt("Start a Project", "General Inquiry");
        } else {
            reply = "The Fabri is an independent creative technology studio helping brands stand out through design, technology, and AI-powered storytelling.";
        }

        return ChatResponse.builder()
                .success(true)
                .reply(reply)
                .action(action)
                .timestamp(LocalDateTime.now().toString())
                .build();
    }
}
