package com.highspeedloan.backend.loan;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public final class LoanInputs {
    private LoanInputs() {}

    public record Preview(@NotNull @DecimalMin("0.01") @Digits(integer=10, fraction=2)
            BigDecimal principal, @Min(1) @Max(5) int termMonths) {}

    public record Submit(@Pattern(regexp="CUS-[0-9]{3,60}") @NotNull String customerId,
            @NotNull @DecimalMin("0.01") @Digits(integer=10, fraction=2) BigDecimal principal,
            @Min(1) @Max(5) int termMonths) {}

    public record Correction(@NotBlank @Size(max=2000) String reason) {}
}
