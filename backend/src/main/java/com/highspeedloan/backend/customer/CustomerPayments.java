package com.highspeedloan.backend.customer;

import java.util.List;

/** Optional provider implemented by the payment module. Return newest receipts first. */
public interface CustomerPayments {
    record Payment(String date, String title, String receiptId, String amount) {}
    List<Payment> recent(String customerId, int limit);
}
