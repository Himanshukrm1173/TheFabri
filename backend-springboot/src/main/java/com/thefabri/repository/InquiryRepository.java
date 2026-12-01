package com.thefabri.repository;

import com.thefabri.model.Inquiry;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InquiryRepository extends MongoRepository<Inquiry, String> {
    List<Inquiry> findByStatus(String status);
    List<Inquiry> findByEmail(String email);
}
