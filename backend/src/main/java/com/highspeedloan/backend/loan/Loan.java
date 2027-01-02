package com.highspeedloan.backend.loan;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.*;

@Entity
@Table(name = "loans")
public class Loan {
    @Id String id;
    String requestId;
    String customerId;
    BigDecimal principal;
    int termMonths;
    BigDecimal monthlyRate;
    BigDecimal totalRepayable;
    BigDecimal outstanding;
    String status;
    LocalDate startDate;
    String disbursedBy;
    Instant disbursedAt;
}
