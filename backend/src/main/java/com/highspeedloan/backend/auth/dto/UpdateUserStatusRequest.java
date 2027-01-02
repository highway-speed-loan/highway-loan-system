package com.highspeedloan.backend.auth.dto;

import com.highspeedloan.backend.auth.entity.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateUserStatusRequest(

        @NotNull(message = "User status is required")
        UserStatus status

) {}