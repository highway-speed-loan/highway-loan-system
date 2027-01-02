package com.highspeedloan.backend.auth.dto;

import com.highspeedloan.backend.auth.entity.User;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String role,
        String status,
        String branch
) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                user.getStatus().name(),
                user.getBranch()
        );
    }
}
