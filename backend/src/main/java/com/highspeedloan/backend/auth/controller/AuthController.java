package com.highspeedloan.backend.auth.controller;

import com.highspeedloan.backend.auth.dto.AuthResponse;
import com.highspeedloan.backend.auth.dto.LoginRequest;
import com.highspeedloan.backend.auth.dto.UserResponse;
import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.repository.UserRepository;
import com.highspeedloan.backend.auth.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(
            AuthService authService,
            UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    // POST /api/auth/login
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        AuthResponse response = authService.login(request, httpRequest);

        return ResponseEntity.ok(response);
    }

    // GET /api/auth/me
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(
            Authentication authentication) {

        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new IllegalStateException("Authenticated user not found"));

        return ResponseEntity.ok(UserResponse.from(user));
    }
}
