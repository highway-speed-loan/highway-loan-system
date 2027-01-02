package com.highspeedloan.backend.loan;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.*;

import java.util.*;
import org.springframework.stereotype.Repository;

@Repository
class LoanStore {
    @PersistenceContext private EntityManager db;

    EntityManager entityManager() { return db; }

    String nextId(boolean request) {
        String sql = request ? "select nextval('loan_request_seq')" : "select nextval('loan_seq')";
        return (request ? "REQ-" : "LN-") + String.format(Locale.ROOT, "%04d",
                db.createNativeQuery(sql).getSingleResult());
    }

    LoanRequest request(String id, boolean lock) {
        var row = db.find(LoanRequest.class, id,
                lock ? LockModeType.PESSIMISTIC_WRITE : LockModeType.NONE);
        if (row == null) throw new NoSuchElementException("Unknown loan request");
        return row;
    }

    int active(String customerId, boolean lock) {
        // Separate statements give READ COMMITTED a fresh snapshot after the lock wait.
        if (lock) db.createNativeQuery(
                "select 1 from pg_advisory_xact_lock(270, hashtext(:id))")
                .setParameter("id", customerId).getSingleResult();
        return db.createQuery("""
                select count(l) from Loan l where l.customerId = :id
                and l.status in ('CURRENT','OVERDUE')
                """, Long.class).setParameter("id", customerId).getSingleResult().intValue();
    }
}
