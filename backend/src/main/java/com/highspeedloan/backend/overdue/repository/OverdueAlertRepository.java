package com.highspeedloan.backend.overdue.repository;

import com.highspeedloan.backend.overdue.entity.OverdueAlert;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OverdueAlertRepository extends JpaRepository<OverdueAlert, Long> {
    boolean existsByLoanIdAndType(String loanId, OverdueAlert.AlertType type);
    java.util.Optional<OverdueAlert> findByLoanIdAndType(String loanId, OverdueAlert.AlertType type);
    List<OverdueAlert> findTop100ByOrderByCreatedAtDesc();
    List<OverdueAlert> findByLoanIdOrderByCreatedAtDesc(String loanId);
}
