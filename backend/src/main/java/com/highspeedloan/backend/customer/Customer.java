package com.highspeedloan.backend.customer;

import jakarta.persistence.*;
import java.time.*;

@Entity
@org.hibernate.annotations.DynamicUpdate
@Table(name = "customers")
class Customer {
    @Id String id;
    String fullName;
    String nic;
    String mobile;
    String email;
    String street;
    String city;
    String district;
    String branch;
    String photoKey;
    String photoContentType;
    LocalDate registeredDate;
    Instant createdAt;
    Instant updatedAt;

    @PrePersist
    void register() {
        createdAt = updatedAt = Instant.now();
        registeredDate = LocalDate.now(ZoneId.of("Asia/Colombo"));
    }

    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }
}
