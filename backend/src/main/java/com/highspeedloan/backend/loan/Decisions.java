package com.highspeedloan.backend.loan;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Decisions {
    private final LoanStore store;
    private final Origination origination;

    Decisions(LoanStore store, Origination origination) {
        this.store = store;
        this.origination = origination;
    }

    @Transactional
    public RequestView approve(String id, String actor) {
        var r = store.request(id, true);
        r.require("PENDING");
        origination.checkLimit(r.customerId);
        r.review(actor, null);
        return RequestView.of(r);
    }

    @Transactional
    public RequestView sendBack(String id, String actor, String reason) {
        if (reason == null) throw new IllegalArgumentException("Correction reason required");
        var r = store.request(id, true);
        r.review(actor, reason);
        return RequestView.of(r);
    }
}
