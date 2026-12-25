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

        if (query.contains("website") || query.contains("cost") || query.contains("price")) {
            reply = "Our Scoped Business Website is ₹20,000 ($250) delivered in 2-3 weeks with bespoke React/TypeScript code, mobile perfection, and SEO setup. Our complete Launch + Enquiries bundle (Website + AI Chatbot) is ₹23,000 ($290).";
            action = new ChatResponse.ActionPrompt("Book Website Project", "Website Development");
        } else if (query.contains("video") || query.contains("film") || query.contains("ai")) {
            reply = "Our Scoped 60-second AI Video promo is ₹6,000 ($75) with 5-7 days turnaround, featuring cinematic diffusion scenes, licensed audio, and 9:16 vertical reels for social channels.";
            action = new ChatResponse.ActionPrompt("Commission AI Video", "AI Video Production");
        } else if (query.contains("timeline") || query.contains("turnaround") || query.contains("how long")) {
            reply = "Standard web projects take 2 to 3 weeks. AI Video promos take 5-7 days. We follow a strict 4-phase methodology (Discover, Design, Develop, Deliver) with zero scope drift.";
        } else if (query.contains("start") || query.contains("contact") || query.contains("hire") || query.contains("talk")) {
            reply = "You can submit your project parameters directly in our inquiry form or send a message to our creative director on WhatsApp for immediate scope discussion.";
            action = new ChatResponse.ActionPrompt("Start Your Project", "General Inquiry");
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
