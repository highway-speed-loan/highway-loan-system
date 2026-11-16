import React from 'react';
import { Link, useParams } from 'react-router';
import { INITIAL_CUSTOMERS } from '../data/customersData';
import './CustomerAccount.css';

const CustomerAccount: React.FC = () => {
  const { id } = useParams();
  const customer =
    INITIAL_CUSTOMERS.find((item) => item.id === id) || INITIAL_CUSTOMERS[0];

  return (
    <main className="content">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>{customer.name}</h1>
          <p className="muted">
            Customer account / {customer.id} / {customer.branch} branch
          </p>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="cust-account-grid">
        {/* Left Profile Card */}
        <aside className="card cust-profile-card">
          <div className="cust-avatar-initials">{customer.initials}</div>
          <h2 className="cust-profile-name">{customer.name}</h2>
          <p className="cust-profile-meta">
            {customer.id} · Registered {customer.registeredDate}
          </p>

          <span className="status status-current cust-loan-badge">
            {customer.activeLoans} of {customer.maxLoans} active loans
          </span>

          <hr className="cust-divider" />

          <div className="cust-contact-block">
            <small className="cust-section-label">CONTACT</small>
            <div className="cust-contact-phone">{customer.mobile}</div>
            <div className="cust-contact-email">{customer.email}</div>
            <div className="cust-contact-address">
              {customer.street}
              <br />
              {customer.city}, {customer.district}
            </div>
          </div>

          <div className="cust-profile-actions">
            <Link
              to={`/admin/customers/${customer.id}/edit`}
              className="secondary-button cust-full-btn"
            >
              Edit customer details
            </Link>
            <Link
              to="/admin/loans/new"
              className="primary-button cust-full-btn"
            >
              Create loan request
            </Link>
          </div>
        </aside>

        {/* Right Loans & Recent Payments */}
        <div className="cust-account-main">
          <h3 className="cust-sub-heading">Loans and balances</h3>

          <div className="cust-loans-row">
            {customer.loans.map((loan) => (
              <div className="card cust-loan-card" key={loan.id}>
                <div>
                  <span
                    className={`status ${
                      loan.status === 'Active'
                        ? 'status-current'
                        : 'cust-status-settled'
                    }`}
                  >
                    {loan.status}
                  </span>
                  <div className="cust-loan-code">{loan.id}</div>
                  <div className="cust-loan-amount">{loan.balance}</div>
                  <div className="cust-loan-sub">{loan.subtitle}</div>
                </div>

                {loan.status === 'Active' ? (
                  <Link
                    to="/admin/loans"
                    className="secondary-button cust-full-btn"
                  >
                    View {loan.id}
                  </Link>
                ) : (
                  <div className="cust-loan-footer">{loan.footerNote}</div>
                )}
              </div>
            ))}
          </div>

          {/* Recent Payments Card */}
          <section className="card cust-payments-card">
            <div className="cust-payments-head">
              <h3>Recent payments</h3>
              <span className="muted">Loan {customer.latestLoan}</span>
            </div>

            {customer.recentPayments.length > 0 ? (
              <div className="cust-payments-list">
                {customer.recentPayments.map((payment) => (
                  <div className="cust-payment-row" key={payment.receiptId}>
                    <span className="cust-pay-date">{payment.date}</span>
                    <div className="cust-pay-info">
                      <b>{payment.title}</b>
                      <small>{payment.receiptId}</small>
                    </div>
                    <b className="cust-pay-amount">{payment.amount}</b>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted" style={{ padding: '16px 20px' }}>
                No recent payments recorded for this customer.
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default CustomerAccount;