package com.highspeedloan.backend.auth.controller;

import com.highspeedloan.backend.auth.dto.CreateUserRequest;
import com.highspeedloan.backend.auth.dto.UpdateUserRequest;
import com.highspeedloan.backend.auth.dto.UpdateUserStatusRequest;
import com.highspeedloan.backend.auth.dto.UserResponse;
import com.highspeedloan.backend.auth.service.AdminUserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('OWNER')")
@SecurityRequirement(name = "bearerAuth")
public class AdminUserController {

    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    // GET /api/admin/users
    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {

        return ResponseEntity.ok(
                adminUserService.getAllUsers()
        );
    }

    // POST /api/admin/users
    @PostMapping
    public ResponseEntity<UserResponse> createUser(
            @Valid @RequestBody CreateUserRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {

        UserResponse response = adminUserService.createUser(
                request,
                authentication.getName(),
                httpRequest
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // PUT /api/admin/users/{id}
    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {

        UserResponse response = adminUserService.updateUser(
                id,
                request,
                authentication.getName(),
                httpRequest
        );

        return ResponseEntity.ok(response);
    }

    // PATCH /api/admin/users/{id}/status
    @PatchMapping("/{id}/status")
    public ResponseEntity<UserResponse> updateUserStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {

        UserResponse response = adminUserService.updateUserStatus(
                id,
                request.status(),
                authentication.getName(),
                httpRequest
        );

        return ResponseEntity.ok(response);
    }
}