package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.IntStream;

public record RepaymentPlan(BigDecimal principal, int termMonths, BigDecimal monthlyRate,
        BigDecimal totalInterest, BigDecimal totalRepayable, int installmentCount,
        BigDecimal dailyAmount, BigDecimal finalAmount, List<Due> schedule) {
    static final BigDecimal RATE = new BigDecimal("0.10");
    public record Due(int installmentNo, LocalDate dueDate, BigDecimal amount) {}

    static RepaymentPlan calculate(BigDecimal amount, int months, BigDecimal rate, LocalDate start) {
        if (months < 1 || months > 5 || amount.signum() <= 0 || amount.scale() > 2)
            throw new IllegalArgumentException("Invalid principal or term");
        int days = (int) ChronoUnit.DAYS.between(start, start.plusMonths(months));
        var interest = amount.multiply(rate).multiply(BigDecimal.valueOf(months))
                .setScale(2, RoundingMode.HALF_UP);
        var total = amount.add(interest);
        var daily = total.divide(BigDecimal.valueOf(days), 2, RoundingMode.DOWN);
        if (daily.signum() == 0 || total.precision() > 12)
            throw new IllegalArgumentException("Amount outside supported installment range");
        var last = total.subtract(daily.multiply(BigDecimal.valueOf(days - 1)));
        var schedule = IntStream.rangeClosed(1, days)
                .mapToObj(i -> new Due(i, start.plusDays(i), i == days ? last : daily)).toList();
        return new RepaymentPlan(amount, months, rate, interest, total, days, daily, last, schedule);
    }
}
