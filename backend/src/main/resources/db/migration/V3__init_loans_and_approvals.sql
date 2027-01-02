CREATE SEQUENCE loan_request_seq START 22;
CREATE SEQUENCE loan_seq START 1049;

CREATE TABLE loan_requests (
    id varchar(32) PRIMARY KEY,
    customer_id varchar(64) NOT NULL,
    principal numeric(12,2) NOT NULL CHECK (principal > 0),
    term_months integer NOT NULL CHECK (term_months BETWEEN 1 AND 5),
    monthly_rate numeric(6,4) NOT NULL,
    status varchar(48) NOT NULL CHECK (status IN
        ('PENDING','APPROVED_AWAITING_DISBURSEMENT','RETURNED','DISBURSED')),
    submitted_by text NOT NULL, submitted_at timestamptz NOT NULL,
    reviewed_by text, reviewed_at timestamptz, reason text,
    CHECK (status <> 'RETURNED' OR nullif(trim(reason),'') IS NOT NULL)
);
CREATE INDEX pending_requests ON loan_requests(status, submitted_at);

CREATE TABLE loans (
    id varchar(32) PRIMARY KEY,
    request_id varchar(32) UNIQUE NOT NULL REFERENCES loan_requests,
    customer_id varchar(64) NOT NULL,
    principal numeric(12,2) NOT NULL,
    term_months integer NOT NULL,
    monthly_rate numeric(6,4) NOT NULL,
    total_repayable numeric(12,2) NOT NULL,
    outstanding numeric(12,2) NOT NULL CHECK (outstanding BETWEEN 0 AND total_repayable),
    status varchar(16) NOT NULL CHECK (status IN ('CURRENT','OVERDUE','SETTLED')),
    start_date date NOT NULL, disbursed_by text NOT NULL, disbursed_at timestamptz NOT NULL
);
CREATE INDEX borrower_loans ON loans(customer_id,status);

CREATE TABLE installment_schedules (
    loan_id varchar(32) REFERENCES loans,
    installment_no integer NOT NULL,
    due_date date NOT NULL,
    amount numeric(12,2) NOT NULL CHECK (amount > 0),
    paid_amount numeric(12,2) DEFAULT 0 NOT NULL CHECK (paid_amount BETWEEN 0 AND amount),
    PRIMARY KEY (loan_id, installment_no),
    UNIQUE (loan_id, due_date)
);
