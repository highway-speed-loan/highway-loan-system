package com.highspeedloan.backend.overdue.repository;

import com.highspeedloan.backend.overdue.entity.RecoveryContact;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecoveryContactRepository extends JpaRepository<RecoveryContact, Long> {
    List<RecoveryContact> findByRecoveryCaseIdOrderByContactedAtDesc(Long recoveryCaseId);
}
