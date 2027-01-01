package com.highspeedloan.backend.auth.service;

import com.highspeedloan.backend.auth.dto.CreateUserRequest;
import com.highspeedloan.backend.auth.dto.UpdateUserRequest;
import com.highspeedloan.backend.auth.dto.UserResponse;
import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.entity.UserRole;
import com.highspeedloan.backend.auth.entity.UserStatus;
import com.highspeedloan.backend.auth.repository.UserRepository;
import com.highspeedloan.backend.common.audit.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public AdminUserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    // Get all users
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    // Create a new user
    @Transactional
    public UserResponse createUser(
            CreateUserRequest request,
            String actorEmail,
            HttpServletRequest httpRequest) {

        String email = normalizeEmail(request.email());

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "A user with this email already exists."
            );
        }

        if (request.role() == UserRole.OWNER) {
            throw new IllegalArgumentException(
                    "OWNER accounts cannot be created through user management."
            );
        }

        String branch = normalizeBranch(request.branch());

        User user = new User(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password()),
                request.role(),
                UserStatus.ACTIVE,
                branch
        );

        User savedUser = userRepository.save(user);

        User actor = getActor(actorEmail);

        auditLogService.log(
                actor,
                "USER_CREATED",
                "USER",
                savedUser.getId().toString(),
                "Created user: " + savedUser.getEmail(),
                httpRequest
        );

        return UserResponse.from(savedUser);
    }

    // Update an existing user
    @Transactional
    public UserResponse updateUser(
            Long id,
            UpdateUserRequest request,
            String actorEmail,
            HttpServletRequest httpRequest) {

        User user = getUser(id);

        if (user.getRole() == UserRole.OWNER) {
            throw new IllegalArgumentException(
                    "The OWNER account cannot be modified through user management."
            );
        }

        String email = normalizeEmail(request.email());

        if (userRepository.existsByEmail(email)
                && !user.getEmail().equalsIgnoreCase(email)) {

            throw new IllegalArgumentException(
                    "A user with this email already exists."
            );
        }

        if (request.role() == UserRole.OWNER) {
            throw new IllegalArgumentException(
                    "Users cannot be promoted to OWNER through user management."
            );
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setRole(request.role());
        user.setBranch(normalizeBranch(request.branch()));

        User updatedUser = userRepository.save(user);

        User actor = getActor(actorEmail);

        auditLogService.log(
                actor,
                "USER_UPDATED",
                "USER",
                updatedUser.getId().toString(),
                "Updated user: " + updatedUser.getEmail(),
                httpRequest
        );

        return UserResponse.from(updatedUser);
    }

    // Activate or deactivate a user
    @Transactional
    public UserResponse updateUserStatus(
            Long id,
            UserStatus status,
            String actorEmail,
            HttpServletRequest httpRequest) {

        User user = getUser(id);

        if (user.getRole() == UserRole.OWNER) {
            throw new IllegalArgumentException(
                    "The OWNER account status cannot be changed."
            );
        }

        User actor = getActor(actorEmail);

        if (user.getId().equals(actor.getId())
                && status == UserStatus.INACTIVE) {

            throw new IllegalArgumentException(
                    "You cannot deactivate your own account."
            );
        }

        user.setStatus(status);

        User updatedUser = userRepository.save(user);

        auditLogService.log(
                actor,
                "USER_STATUS_UPDATED",
                "USER",
                updatedUser.getId().toString(),
                "Changed user status to " + status,
                httpRequest
        );

        return UserResponse.from(updatedUser);
    }

    // Find user or throw an error
    private User getUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );
    }

    // Find the administrator performing the action
    private User getActor(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated administrator not found."
                        )
                );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeBranch(String branch) {
        return branch == null || branch.isBlank()
                ? "Colombo Branch"
                : branch.trim();
    }
}