package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class RepaymentPlanTest {
    @Test void leapMonth() {
        var plan = RepaymentPlan.calculate(new BigDecimal("1000"), 1, RepaymentPlan.RATE,
                LocalDate.of(2024,1,31));
        assertEquals(29, plan.installmentCount());
        assertEquals(LocalDate.of(2024,2,1), plan.schedule().getFirst().dueDate());
        assertEquals(new BigDecimal("1100.00"), plan.totalRepayable());
    }

    @Test void conserveTotal() {
        for (int term = 1; term <= 5; term++) {
            var plan = RepaymentPlan.calculate(new BigDecimal("12345.67"), term,
                    RepaymentPlan.RATE, LocalDate.of(2026,10,21));
            assertEquals(plan.totalRepayable(), plan.schedule().stream()
                    .map(RepaymentPlan.Due::amount).reduce(BigDecimal.ZERO, BigDecimal::add));
            assertEquals(plan.finalAmount(), plan.schedule().getLast().amount());
        }
    }

    @Test void rejectInvalidTerms() {
        for (int term : new int[]{0,6})
            assertThrows(IllegalArgumentException.class, () -> RepaymentPlan.calculate(
                    BigDecimal.TEN, term, RepaymentPlan.RATE, LocalDate.now()));
    }
}
