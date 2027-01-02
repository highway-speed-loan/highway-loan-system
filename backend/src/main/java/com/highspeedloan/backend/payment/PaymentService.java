package com.highspeedloan.backend.payment;

import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.repository.UserRepository;
import com.highspeedloan.backend.common.audit.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class PaymentService {
    private final JdbcClient jdbc;
    private final Ledger ledger;
    private final UserRepository users;
    private final AuditLogService audit;
    private final ApplicationEventPublisher events;

    PaymentService(JdbcClient jdbc, Ledger ledger, UserRepository users, AuditLogService audit,
                   ApplicationEventPublisher events) {
        this.jdbc = jdbc;
        this.ledger = ledger;
        this.users = users;
        this.audit = audit;
        this.events = events;
    }

    record Result(Ledger.Entry entry, boolean created) {}
    record Loan(String customerId, String customerName, BigDecimal outstanding, String status) {}
    record Due(int installmentNo, LocalDate dueDate, BigDecimal unpaid) {}

    static void checkMethod(String method) {
        if (!"Cash".equals(method) && !"Bank transfer".equals(method)) {
            throw new IllegalArgumentException("Method must be Cash or Bank transfer");
        }
    }

    private User actor(String email) {
        return users.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.FORBIDDEN, "Unknown collector"));
    }

    @Transactional
    public Result record(PaymentController.Input input, String key, String email) {
        checkMethod(input.method());
        var user = actor(email);
        if (key != null) {
            if (key.isBlank() || key.length() > 128) {
                throw new IllegalArgumentException("Idempotency-Key must contain 1 to 128 characters");
            }
            // Serialize retries even if two requests for the same key target different loans.
            jdbc.sql("select pg_advisory_xact_lock(hashtextextended(?, ?))")
                    .params(key, user.getId()).query((rs, row) -> true).single();
            var previous = ledger.replay(user.getId(), key);
            if (previous.isPresent()) {
                var p = previous.get();
                if (!p.loanId().equals(input.loanId()) || !p.method().equals(input.method())
                        || p.amount().compareTo(input.amount()) != 0) {
                    throw new IllegalStateException("Idempotency key already used for another payment");
                }
                return new Result(p, false);
            }
        }

        var loan = jdbc.sql("""
                select l.customer_id, c.full_name customer_name, l.outstanding, l.status
                from loans l join customers c on c.id = l.customer_id
                where l.id = ? for update of l
                """).param(input.loanId()).query(Loan.class).optional()
                .orElseThrow(() -> new NoSuchElementException("Loan or customer not found"));
        if ("SETTLED".equals(loan.status())) throw new IllegalStateException("Loan already settled");
        if (input.amount().signum() <= 0 || input.amount().compareTo(loan.outstanding()) > 0) {
            throw new IllegalArgumentException("Amount must be positive and within the outstanding balance");
        }

        var after = loan.outstanding().subtract(input.amount());
        var schedule = jdbc.sql("""
                select installment_no, due_date, amount - paid_amount unpaid
                from installment_schedules where loan_id = ? and paid_amount < amount
                order by due_date for update
                """).param(input.loanId()).query(Due.class).list();
        var unpaid = schedule.stream().map(Due::unpaid).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (unpaid.compareTo(loan.outstanding()) != 0) {
            throw new IllegalStateException("Installments do not match the outstanding balance");
        }

        var left = input.amount();
        int days = schedule.size();
        for (var due : schedule) {
            if (left.signum() == 0) break;
            var applied = left.min(due.unpaid());
            jdbc.sql("""
                    update installment_schedules set paid_amount = paid_amount + ?
                    where loan_id = ? and installment_no = ?
                    """).params(applied, input.loanId(), due.installmentNo()).update();
            if (applied.compareTo(due.unpaid()) == 0) days--;
            left = left.subtract(applied);
        }

        String status = loan.status();
        if (after.signum() == 0) status = "SETTLED";
        else if (!schedule.get(schedule.size() - days).dueDate().isBefore(LocalDate.now(Ledger.COLOMBO))) {
            status = "CURRENT";
        }
        jdbc.sql("update loans set outstanding = ?, status = ? where id = ?")
                .params(after, status, input.loanId()).update();

        var suffix = UUID.randomUUID().toString();
        var paymentId = "PAY-" + suffix;
        var receiptId = "RCP-" + suffix;
        jdbc.sql("""
                insert into payments(id,loan_id,customer_id,customer_name,collector_id,collected_by,
                    amount,method,balance_after,remaining_days,idempotency_key)
                values (?,?,?,?,?,?,?,?,?,?,?)
                """).params(paymentId, input.loanId(), loan.customerId(), loan.customerName(),
                        user.getId(), user.getFullName(), input.amount(), input.method(), after, days)
                .param(key).update();
        jdbc.sql("insert into receipts(id,payment_id) values (?,?)").params(receiptId, paymentId).update();
        var entry = ledger.receipt(receiptId);
        events.publishEvent(new PaymentRecorded(paymentId, receiptId, input.loanId(), loan.customerId(),
                entry.amount(), entry.balanceAfter(), days, status, entry.paidAt()));
        return new Result(entry, true);
    }

    @Transactional
    public Ledger.Entry reprint(String id, String email, HttpServletRequest request) {
        var user = actor(email);
        int changed = jdbc.sql("""
                update receipts set reprint_count = reprint_count + 1,
                    last_reprinted_at = clock_timestamp(), last_reprinted_by = ? where id = ?
                """).params(user.getId(), id).update();
        if (changed == 0) throw new NoSuchElementException("Receipt not found");
        var copy = ledger.receipt(id).asCopy();
        audit.log(user, "RECEIPT_REPRINT", "Receipt", id, copy.label(), request,
                Map.of("paymentId", copy.paymentId(), "copy", copy.reprintCount(),
                       "reprintedAt", copy.lastReprintedAt().toString()));
        return copy;
    }
}
