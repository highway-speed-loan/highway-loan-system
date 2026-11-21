import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Printer, Copy, Bluetooth } from 'lucide-react';
import { INITIAL_PAYMENTS } from '../data/paymentsData';
import './ReceiptsPrinter.css';

const ReceiptsPrinter: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialReceipt =
    searchParams.get('receipt') || 'RCP-1021-01';

  const [selectedReceiptId, setSelectedReceiptId] = useState(initialReceipt);
  const [isReprint, setIsReprint] = useState(true);
  const [reprintNumber, setReprintNumber] = useState(1);
  const [printerStatus, setPrinterStatus] = useState<'Connected' | 'Reconnecting...'>('Connected');

  const selected =
    INITIAL_PAYMENTS.find((p) => p.receiptId === selectedReceiptId) ||
    INITIAL_PAYMENTS[2];

  const handlePrintOriginal = () => {
    setIsReprint(false);
    window.print();
  };

  const handleReprintCopy = () => {
    setIsReprint(true);
    setReprintNumber((prev) => prev + 1);
    window.print();
  };

  const handleReconnect = () => {
    setPrinterStatus('Reconnecting...');
    setTimeout(() => setPrinterStatus('Connected'), 700);
  };

  return (
    <main className="content">
      {/* Top Breadcrumb Back Link */}
      <div className="rcp-crumb">
        <Link to="/admin/payments">← Payments</Link>
        <span> / Receipts &amp; printer</span>
      </div>

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <h1>Receipts &amp; printer</h1>
          <p className="muted">
            Print original receipts or clearly marked copies of recorded payments.
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="rcp-grid">
        {/* Left Controls Column */}
        <div className="rcp-left-col">
          {/* Select a receipt card */}
          <section className="card rcp-card">
            <h2>Select a receipt</h2>

            <div className="rcp-field">
              <label>Receipt reference</label>
              <select
                value={selectedReceiptId}
                onChange={(e) => {
                  setSelectedReceiptId(e.target.value);
                  setReprintNumber(1);
                }}
              >
                {INITIAL_PAYMENTS.map((p) => (
                  <option key={p.receiptId} value={p.receiptId}>
                    {p.receiptId} · {p.customerName}
                  </option>
                ))}
              </select>
            </div>

            <div className="rcp-meta-rows">
              <div>
                <span>Original payment</span>
                <b>{selected.paymentId}</b>
              </div>
              <div>
                <span>Original receipt issued</span>
                <b>{selected.issuedTime}</b>
              </div>
            </div>

            <div className="rcp-btn-row">
              <button
                type="button"
                className="secondary-button"
                onClick={handlePrintOriginal}
              >
                <Printer size={15} />
                <span>Print original</span>
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handleReprintCopy}
              >
                <Copy size={15} />
                <span>Reprint copy</span>
              </button>
            </div>
          </section>

          {/* Office printer card */}
          <section className="card rcp-card">
            <div className="rcp-card-head">
              <h2>Office printer</h2>
              <span className="status status-current">{printerStatus}</span>
            </div>

            <div className="rcp-device-box">
              <span className="rcp-bt-icon">
                <Bluetooth size={16} />
              </span>
              <div>
                <b>HSL Office Printer 01</b>
                <small>58 mm thermal · Office device</small>
              </div>
            </div>

            <div className="rcp-meta-rows">
              <div>
                <span>Connection</span>
                <b>Paired · Ready</b>
              </div>
              <div>
                <span>Last printed</span>
                <b>21 Oct 2026 · 16:30</b>
              </div>
            </div>

            <div className="rcp-btn-row">
              <button
                type="button"
                className="secondary-button"
                onClick={handleReconnect}
              >
                Reconnect
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => window.print()}
              >
                Test print
              </button>
            </div>
          </section>

          {/* Green Reprint Notice Banner */}
          <div className="rcp-green-banner">
            <span className="rcp-green-icon">ⓘ</span>
            <div>
              <b>A reprint is not a new payment</b>
              <p>
                Keep {selected.paymentId} and {selected.receiptId} unchanged.
                The copy is marked REPRINT; the amount and loan balance remain
                unchanged.
              </p>
            </div>
          </div>
        </div>

        {/* Right Thermal Receipt Preview Card */}
        <section className="card rcp-preview-panel">
          <div className="rcp-preview-head">
            <h2>Receipt preview</h2>
            <span className="rcp-badge-pill">
              {isReprint ? 'Reprint copy' : 'Original receipt'}
            </span>
          </div>

          <div className="rcp-paper-wrap">
            <div className="rcp-thermal-paper">
              <div className="rcp-paper-top">
                <strong>HIGHWAY SPEED LOAN</strong>
                <span>Colombo branch · 011 234 5678</span>
                <b>PAYMENT RECEIPT</b>
                {isReprint && (
                  <span className="rcp-reprint-tag">
                    REPRINT · COPY {reprintNumber}
                  </span>
                )}
              </div>

              <div className="rcp-paper-divider" />

              <div className="rcp-paper-rows">
                <div>
                  <span>Receipt</span>
                  <b>{selected.receiptId}</b>
                </div>
                <div>
                  <span>Payment</span>
                  <b>{selected.paymentId}</b>
                </div>
                <div>
                  <span>Paid on</span>
                  <b>
                    {selected.date} · {selected.time}
                  </b>
                </div>
              </div>

              <div className="rcp-paper-divider" />

              <div className="rcp-paper-rows">
                <div>
                  <span>Customer</span>
                  <b>{selected.customerName}</b>
                </div>
                <div>
                  <span>Customer ID</span>
                  <b>{selected.customerId}</b>
                </div>
                <div>
                  <span>Loan</span>
                  <b>{selected.loanId}</b>
                </div>
                <div>
                  <span>Method</span>
                  <b>{selected.method}</b>
                </div>
              </div>

              <div className="rcp-paper-divider" />

              <div className="rcp-paper-total">
                <small>AMOUNT PAID</small>
                <div>LKR {selected.amount}</div>
              </div>

              <div className="rcp-paper-divider" />

              <div className="rcp-paper-rows">
                <div>
                  <span>Balance after payment</span>
                  <b>{selected.balanceAfter}</b>
                </div>
              </div>

              <div className="rcp-paper-collector">
                Collected by {selected.collectedBy}
              </div>

              <div className="rcp-paper-divider" />

              <p className="rcp-paper-footnote">
                Original issued: {selected.issuedTime} Reprinted: 21 Oct 2026,
                16:30 Same transaction. No additional payment. Thank you for
                your payment.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default ReceiptsPrinter;