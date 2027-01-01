package com.highspeedloan.backend.auth.repository;

import com.highspeedloan.backend.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import com.highspeedloan.backend.auth.entity.UserRole;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
    boolean existsByRole(UserRole role);
}
