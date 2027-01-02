CREATE SEQUENCE customer_seq;
CREATE TABLE customers (
    id varchar(64) PRIMARY KEY,
    full_name varchar(150) NOT NULL,
    nic varchar(20) NOT NULL UNIQUE CHECK (nic = upper(trim(nic))),
    mobile varchar(20) NOT NULL,
    email varchar(254),
    street varchar(255) NOT NULL,
    city varchar(100) NOT NULL,
    district varchar(100),
    branch varchar(100) NOT NULL,
    photo_key varchar(255),
    photo_content_type varchar(100),
    registered_date date NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
);
CREATE INDEX customer_directory_name ON customers(lower(full_name));
CREATE INDEX customer_registration ON customers(registered_date);
