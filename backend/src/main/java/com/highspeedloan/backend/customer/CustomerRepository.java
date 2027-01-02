package com.highspeedloan.backend.customer;

import org.springframework.data.jpa.repository.JpaRepository;

interface CustomerRepository extends JpaRepository<Customer, String> {
    boolean existsByNicAndIdNot(String nic, String id);
}
