package com.highspeedloan.backend.auth.service;

import com.highspeedloan.backend.auth.dto.AuthResponse;
import com.highspeedloan.backend.auth.dto.LoginRequest;
import com.highspeedloan.backend.auth.dto.UserResponse;
import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.entity.UserStatus;
import com.highspeedloan.backend.auth.repository.UserRepository;
import com.highspeedloan.backend.common.audit.AuditLogService;
import com.highspeedloan.backend.common.security.JwtService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditLogService auditLogService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditLogService auditLogService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AuthResponse login(
            LoginRequest request,
            HttpServletRequest httpRequest) {

        // Find user by email
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() ->
                        new BadCredentialsException("Invalid email or password"));

        // Check account status and password
        if (user.getStatus() != UserStatus.ACTIVE
                || !passwordEncoder.matches(
                        request.password(),
                        user.getPasswordHash())) {

            throw new BadCredentialsException("Invalid email or password");
        }

        // Update last login timestamp
        user.setLastLoginAt(OffsetDateTime.now());

        userRepository.save(user);

        // Generate JWT
        String token = jwtService.generateToken(user);

        // Record successful login
        auditLogService.log(
                user,
                "USER_LOGIN",
                "USER",
                user.getId().toString(),
                "User logged in successfully",
                httpRequest
        );

        return new AuthResponse(
                token,
                "Bearer",
                UserResponse.from(user)
        );
    }
}
