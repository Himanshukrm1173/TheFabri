package com.thefabri.controller;

import com.thefabri.model.ChatMessage;
import com.thefabri.model.ChatResponse;
import com.thefabri.service.ChatService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = "*")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> chat(@RequestBody ChatMessage request) {
        ChatResponse response = chatService.processQuery(request.getMessage());
        return ResponseEntity.ok(response);
    }
}
