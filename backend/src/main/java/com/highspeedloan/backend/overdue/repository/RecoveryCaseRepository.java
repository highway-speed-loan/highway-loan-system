package com.highspeedloan.backend.overdue.repository;

import com.highspeedloan.backend.overdue.entity.RecoveryCase;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecoveryCaseRepository extends JpaRepository<RecoveryCase, Long> {
    Optional<RecoveryCase> findByLoanId(String loanId);
    List<RecoveryCase> findAllByOrderByIdDesc();
    List<RecoveryCase> findByStatusOrderByIdDesc(RecoveryCase.Status status);
    List<RecoveryCase> findByAssignedOfficerIdOrderByIdDesc(String officerId);
    List<RecoveryCase> findByStatusAndAssignedOfficerIdOrderByIdDesc(RecoveryCase.Status status, String officerId);
}
