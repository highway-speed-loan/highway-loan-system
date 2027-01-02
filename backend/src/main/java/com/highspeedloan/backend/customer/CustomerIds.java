package com.highspeedloan.backend.customer;

import java.util.Locale;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
record CustomerIds(JdbcClient jdbc) {
    String next() {
        long number = jdbc.sql("select nextval('customer_seq')").query(Long.class).single();
        return String.format(Locale.ROOT, "CUS-%03d", number);
    }
}
