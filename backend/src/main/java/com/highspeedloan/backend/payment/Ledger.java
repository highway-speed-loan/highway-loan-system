package com.highspeedloan.backend.payment;

import com.highspeedloan.backend.customer.CustomerPayments;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class Ledger implements CustomerPayments {
    static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private final JdbcClient jdbc;

    Ledger(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record Entry(String paymentId, String receiptId, String loanId, String customerId,
            String customerName, BigDecimal amount, String method, OffsetDateTime paidAt,
            String collectedBy, BigDecimal balanceAfter, int remainingDays, int reprintCount,
            OffsetDateTime lastReprintedAt, String label) {
        Entry asCopy() {
            return new Entry(paymentId, receiptId, loanId, customerId, customerName, amount, method,
                    paidAt, collectedBy, balanceAfter, remainingDays, reprintCount, lastReprintedAt,
                    "REPRINT · COPY " + reprintCount);
        }
    }

    public record Summary(List<Entry> payments, int count, BigDecimal totalCollected,
            BigDecimal cashTotal, BigDecimal bankTransferTotal) {}

    private static final String SELECT = """
            SELECT p.id payment_id, r.id receipt_id, p.loan_id, p.customer_id, p.customer_name,
                   p.amount, p.method, p.paid_at, p.collected_by, p.balance_after, p.remaining_days,
                   r.reprint_count, r.last_reprinted_at, 'ORIGINAL' AS label
            FROM payments p JOIN receipts r ON r.payment_id = p.id
            """;
    private static final String ORDER = " ORDER BY p.paid_at DESC, p.id DESC";

    Entry receipt(String id) {
        return jdbc.sql(SELECT + " WHERE r.id = ?").param(id).query(Entry.class)
                .optional().orElseThrow(() -> new NoSuchElementException("Receipt not found"));
    }

    Optional<Entry> replay(long collector, String key) {
        return jdbc.sql(SELECT + " WHERE p.collector_id = ? AND p.idempotency_key = ?")
                .params(collector, key).query(Entry.class).optional();
    }

    List<Entry> list(String search, LocalDate date, String method) {
        var sql = new StringBuilder(SELECT).append(" WHERE true");
        List<Object> args = new ArrayList<>();
        if (date != null) {
            sql.append(" AND p.paid_at >= ? AND p.paid_at < ?");
            args.add(date.atStartOfDay(COLOMBO).toOffsetDateTime());
            args.add(date.plusDays(1).atStartOfDay(COLOMBO).toOffsetDateTime());
        }
        if (method != null && !method.isBlank()) {
            PaymentService.checkMethod(method);
            sql.append(" AND p.method = ?");
            args.add(method);
        }
        if (search != null && !search.isBlank()) {
            sql.append("""
                     AND strpos(lower(concat_ws(' ',p.id,r.id,p.loan_id,p.customer_id,p.customer_name)),
                                lower(?)) > 0
                    """);
            args.add(search.strip());
        }
        return jdbc.sql(sql.append(ORDER).toString()).params(args).query(Entry.class).list();
    }

    Summary summary(String search, LocalDate date, String method) {
        var entries = list(search, date, method);
        var total = entries.stream().map(Entry::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        var cash = entries.stream().filter(e -> e.method().equals("Cash"))
                .map(Entry::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new Summary(entries, entries.size(), total, cash, total.subtract(cash));
    }

    @Override
    public List<Payment> recent(String customerId, int limit) {
        return jdbc.sql(SELECT + " WHERE p.customer_id = ?" + ORDER + " LIMIT ?")
                .params(customerId, limit).query(Entry.class).list().stream()
                .map(e -> new Payment(e.paidAt().atZoneSameInstant(COLOMBO).toLocalDate().toString(),
                        e.method() + " · " + e.loanId(), e.receiptId(),
                        String.format(Locale.US, "LKR %,.2f", e.amount()))).toList();
    }
}
