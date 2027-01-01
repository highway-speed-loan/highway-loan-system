package com.highspeedloan.backend.auth.service;

import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.entity.UserRole;
import com.highspeedloan.backend.auth.entity.UserStatus;
import com.highspeedloan.backend.auth.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class OwnerInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap-owner.enabled:false}")
    private boolean enabled;

    @Value("${app.bootstrap-owner.full-name:}")
    private String fullName;

    @Value("${app.bootstrap-owner.email:}")
    private String email;

    @Value("${app.bootstrap-owner.password:}")
    private String password;

    public OwnerInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {

        if (!enabled) {
            return;
        }

        if (fullName.isBlank() || email.isBlank() || password.isBlank()) {
            throw new IllegalStateException(
                    "OWNER bootstrap is enabled, but required credentials are missing."
            );
        }

        if (password.length() < 12) {
            throw new IllegalStateException(
                    "Initial OWNER password must contain at least 12 characters."
            );
        }

        if (userRepository.existsByRole(UserRole.OWNER)) {
            System.out.println(
                    "OWNER account already exists. Bootstrap skipped."
            );
            return;
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalStateException(
                    "The bootstrap email already belongs to another account."
            );
        }

        User owner = new User(
            fullName.trim(),
            normalizedEmail,
            passwordEncoder.encode(password),
            UserRole.OWNER,
            UserStatus.ACTIVE,
            "Colombo Branch"
    );

        userRepository.save(owner);

        System.out.println("Initial OWNER account created successfully.");
    }
}
