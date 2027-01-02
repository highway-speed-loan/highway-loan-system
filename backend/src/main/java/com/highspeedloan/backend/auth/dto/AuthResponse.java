package com.highspeedloan.backend.auth.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        UserResponse user
) {}
