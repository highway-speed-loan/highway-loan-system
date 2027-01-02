package com.highspeedloan.backend.loan;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.*;

@Entity
@Table(name = "installment_schedules")
@IdClass(InstallmentSchedule.Key.class)
public class InstallmentSchedule {
    public record Key(String loanId, int installmentNo) implements java.io.Serializable {}
    @Id String loanId;
    @Id int installmentNo;
    LocalDate dueDate;
    BigDecimal amount;
    BigDecimal paidAmount = BigDecimal.ZERO;

    protected InstallmentSchedule() {}

    InstallmentSchedule(String id, RepaymentPlan.Due due) {
        loanId = id;
        installmentNo = due.installmentNo();
        dueDate = due.dueDate();
        amount = due.amount();
    }
}
