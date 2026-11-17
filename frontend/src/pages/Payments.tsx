import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Printer } from 'lucide-react';
import { INITIAL_PAYMENTS } from '../data/paymentsData';
import './Payments.css';

const Payments: React.FC = () => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('21 Oct 2026');
  const [methodFilter, setMethodFilter] = useState('All methods');

  const visible = useMemo(() => {
    return INITIAL_PAYMENTS.filter((item) => {
      const matchesSearch =
        `${item.paymentId} ${item.receiptId} ${item.loanId} ${item.customerName}`
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesDate =
        dateFilter === 'All dates' || item.date === dateFilter;
      const matchesMethod =
        methodFilter === 'All methods' || item.method === methodFilter;

      return matchesSearch && matchesDate && matchesMethod;
    });
  }, [search, dateFilter, methodFilter]);

  const totalCollected = visible.reduce(
    (sum, item) => sum + item.numericAmount,
    0
  );

  return (
    <main className="content">
      {/* Page Heading with Primary & Secondary Buttons */}
      <div className="page-heading">
        <div>
          <h1>Payments</h1>
          <p className="muted">
            Review daily collections and record customer repayments.
          </p>
        </div>
        <div className="pay-heading-actions">
          <Link className="primary-button" to="/admin/loans">
            <b>＋</b> Record payment
          </Link>
          <Link className="secondary-button" to="/admin/payments/receipts">
            <Printer size={15} />
            <span>Receipts &amp; printer</span>
          </Link>
        </div>
      </div>

      {/* Top Summary Bento Cards */}
      <div className="pay-summary-grid">
        <div className="card pay-big-stat">
          <small className="muted">Collected · {dateFilter}</small>
          <div className="pay-big-amount">
            LKR {totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="pay-right-stats">
          <div className="card pay-mini-stat">
            <small className="muted">Payments recorded</small>
            <div className="pay-mini-value">{visible.length}</div>
          </div>

          <div className="card pay-mini-stat">
            <small className="muted">Method</small>
            <div className="pay-mini-sub">
              Cash · LKR {totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* Payments Table Card */}
      <section className="card register">
        <div className="filters">
          <input
            className="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="⌕  Search payment, receipt, loan or customer"
          />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option>21 Oct 2026</option>
            <option>All dates</option>
          </select>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
          >
            <option>All methods</option>
            <option>Cash</option>
            <option>Bank transfer</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Payment / Loan</th>
                <th>Customer</th>
                <th>Amount (LKR)</th>
                <th>Time</th>
                <th>Collected by</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((payment) => (
                <tr key={payment.paymentId}>
                  <td>
                    <b>{payment.paymentId}</b>
                    <small>{payment.loanId}</small>
                  </td>
                  <td>
                    <b>{payment.customerName}</b>
                  </td>
                  <td>
                    <b>{payment.amount}</b>
                  </td>
                  <td>{payment.time}</td>
                  <td>{payment.collectedBy}</td>
                  <td>
                    <Link
                      className="text-button"
                      to={`/admin/payments/receipts?receipt=${payment.receiptId}`}
                    >
                      {payment.receiptId} →
                    </Link>
                  </td>
                </tr>
              ))}
              {!visible.length && (
                <tr>
                  <td colSpan={6} className="empty-row">
                    No payments match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="register-footer">
          <span>
            Showing {visible.length} of {INITIAL_PAYMENTS.length} payments · 21 October 2026
          </span>
          <span>
            Previous&nbsp;&nbsp;&nbsp; <b>1</b>&nbsp;&nbsp;&nbsp; Next
          </span>
        </div>
      </section>

      {/* Bottom Informational Notice */}
      <div className="pay-info-banner">
        <span className="pay-info-icon">ⓘ</span>
        <div>
          <b>Every payment has one original receipt</b>
          <p>
            Use Receipts &amp; printer to print or reprint an existing receipt.
            Reprinting preserves its original references and does not record
            another payment.
          </p>
        </div>
      </div>
    </main>
  );
};

export default Payments;