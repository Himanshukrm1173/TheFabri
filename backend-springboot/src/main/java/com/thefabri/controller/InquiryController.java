package com.thefabri.controller;

import com.thefabri.model.Inquiry;
import com.thefabri.service.InquiryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inquiries")
@CrossOrigin(origins = "*")
public class InquiryController {

    private final InquiryService inquiryService;

    public InquiryController(InquiryService inquiryService) {
        this.inquiryService = inquiryService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> submitInquiry(@Valid @RequestBody Inquiry inquiry) {
        Inquiry saved = inquiryService.createInquiry(inquiry);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Your project brief has been received by The Fabri.");
        response.put("data", saved);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllInquiries() {
        List<Inquiry> inquiries = inquiryService.getAllInquiries();

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("count", inquiries.size());
        response.put("data", inquiries);

        return ResponseEntity.ok(response);
    }
}
