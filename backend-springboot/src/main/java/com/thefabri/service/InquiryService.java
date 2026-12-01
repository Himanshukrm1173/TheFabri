package com.thefabri.service;

import com.thefabri.model.Inquiry;
import com.thefabri.repository.InquiryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class InquiryService {

    private final InquiryRepository inquiryRepository;
    private final List<Inquiry> inMemoryFallback = new CopyOnWriteArrayList<>();

    public InquiryService(@Autowired(required = false) InquiryRepository inquiryRepository) {
        this.inquiryRepository = inquiryRepository;
    }

    public Inquiry createInquiry(Inquiry inquiry) {
        if (inquiry.getCreatedAt() == null) {
            inquiry.setCreatedAt(LocalDateTime.now());
        }
        if (inquiry.getStatus() == null) {
            inquiry.setStatus("new");
        }

        try {
            if (inquiryRepository != null) {
                return inquiryRepository.save(inquiry);
            }
        } catch (Exception e) {
            System.out.println("Notice: MongoDB unavailable, persisting to in-memory store: " + e.getMessage());
        }

        if (inquiry.getId() == null) {
            inquiry.setId("inq_" + UUID.randomUUID().toString().substring(0, 8));
        }
        inMemoryFallback.add(inquiry);
        return inquiry;
    }

    public List<Inquiry> getAllInquiries() {
        try {
            if (inquiryRepository != null) {
                return inquiryRepository.findAll();
            }
        } catch (Exception e) {
            // fallback
        }
        return new ArrayList<>(inMemoryFallback);
    }
}
