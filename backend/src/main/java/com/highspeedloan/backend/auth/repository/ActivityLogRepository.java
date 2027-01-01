package com.highspeedloan.backend.auth.repository;

import com.highspeedloan.backend.auth.entity.ActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository
        extends JpaRepository<ActivityLog, Long> {

    List<ActivityLog> findAllByOrderByCreatedAtDesc();

    List<ActivityLog> findByUser_IdOrderByCreatedAtDesc(Long userId);

    List<ActivityLog> findByActionOrderByCreatedAtDesc(String action);
}
