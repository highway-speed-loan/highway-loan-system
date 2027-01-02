CREATE TABLE payments (
    id varchar(40) PRIMARY KEY,
    loan_id varchar(32) NOT NULL REFERENCES loans,
    customer_id varchar(64) NOT NULL REFERENCES customers,
    customer_name varchar(150) NOT NULL,
    collector_id bigint NOT NULL REFERENCES users,
    collected_by varchar(150) NOT NULL,
    amount numeric(12,2) NOT NULL CHECK (amount > 0),
    method varchar(20) NOT NULL CHECK (method IN ('Cash','Bank transfer')),
    paid_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    balance_after numeric(12,2) NOT NULL CHECK (balance_after >= 0),
    remaining_days integer NOT NULL CHECK (remaining_days >= 0),
    idempotency_key varchar(128),
    UNIQUE (collector_id, idempotency_key)
);
CREATE INDEX payments_paid ON payments(paid_at DESC);
CREATE INDEX payments_customer ON payments(customer_id, paid_at DESC);
CREATE INDEX payments_loan ON payments(loan_id, paid_at DESC);

CREATE TABLE receipts (
    id varchar(40) PRIMARY KEY,
    payment_id varchar(40) NOT NULL UNIQUE REFERENCES payments,
    reprint_count integer NOT NULL DEFAULT 0 CHECK (reprint_count >= 0),
    last_reprinted_at timestamptz,
    last_reprinted_by bigint REFERENCES users
);
