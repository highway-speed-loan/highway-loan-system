import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Printer, Copy, Bluetooth } from 'lucide-react';
import { INITIAL_PAYMENTS } from '../data/paymentsData';
import './ReceiptsPrinter.css';

const LAST_PRINTED = '21 Oct 2026 · 16:30';

const ReceiptsPrinter: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isUnavailable = pathname.endsWith('/unavailable');

  const requestedReceipt = searchParams.get('receipt');
  const selected =
    INITIAL_PAYMENTS.find((p) => p.receiptId === requestedReceipt) ||
    INITIAL_PAYMENTS[2];

  const [isReprint, setIsReprint] = useState(true);
  const [reprintNumber, setReprintNumber] = useState(1);
  const [connectedStatus, setConnectedStatus] = useState<
    'Connected' | 'Reconnecting...'
  >('Connected');
  const [unavailablePhase, setUnavailablePhase] = useState<
    'idle' | 'reconnecting' | 'failed'
  >('idle');
  const reconnectTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (reconnectTimer.current !== null) {
        window.clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
    };
  }, []);

  const receiptQuery = `receipt=${encodeURIComponent(selected.receiptId)}`;
  const connectedPath = `/admin/payments/receipts?${receiptQuery}`;
  const unavailablePath = `/admin/payments/receipts/unavailable?${receiptQuery}`;

  const selectReceipt = (receiptId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('receipt', receiptId);
    setSearchParams(next, { replace: true });
    setReprintNumber(1);
  };

  const handlePrintOriginal = () => {
    if (isUnavailable) return;
    setIsReprint(false);
    window.print();
  };

  const handleReprintCopy = () => {
    if (isUnavailable) return;
    setIsReprint(true);
    setReprintNumber((prev) => prev + 1);
    window.print();
  };

  const handleConnectedReconnect = () => {
    if (reconnectTimer.current !== null) return;
    setConnectedStatus('Reconnecting...');
    reconnectTimer.current = window.setTimeout(() => {
      reconnectTimer.current = null;
      setConnectedStatus('Connected');
    }, 700);
  };

  const attemptReconnect = (outcome: 'success' | 'fail') => {
    if (reconnectTimer.current !== null) return;
    const receiptId = selected.receiptId;
    setUnavailablePhase('reconnecting');
    reconnectTimer.current = window.setTimeout(() => {
      reconnectTimer.current = null;
      if (outcome === 'success') {
        navigate(`/admin/payments/receipts?receipt=${encodeURIComponent(receiptId)}`);
        return;
      }
      setUnavailablePhase('failed');
    }, 700);
  };

  const printLocked = isUnavailable;
  const reconnecting = isUnavailable && unavailablePhase === 'reconnecting';
  const statusLabel = isUnavailable
    ? reconnecting
      ? 'Reconnecting...'
      : 'Unavailable'
    : connectedStatus;
  const statusClass = isUnavailable
    ? reconnecting
      ? 'status status-settled'
      : 'status status-overdue'
    : 'status status-current';

  return (
    <main className="content">
      <div className="rcp-crumb">
        <Link to="/admin/payments">← Payments</Link>
        {isUnavailable ? (
          <>
            <span> / </span>
            <Link to={connectedPath}>Receipts &amp; printer</Link>
            <span> / Printer unavailable</span>
          </>
        ) : (
          <span> / Receipts &amp; printer</span>
        )}
      </div>

      <div className="page-heading">
        <div>
          <h1>Receipts &amp; printer</h1>
          <p className="muted">
            {isUnavailable
              ? 'The office printer is unavailable. Saved receipts stay unchanged.'
              : 'Print original receipts or clearly marked copies of recorded payments.'}
          </p>
        </div>
      </div>

      {isUnavailable && (
        <div
          className="rcp-warning-banner"
          role="status"
          id="printer-unavailable-note"
        >
          <span className="rcp-warning-icon" aria-hidden="true">
            !
          </span>
          <div>
            <b>Office printer unavailable</b>
            <p>
              The original payment {selected.paymentId} and receipt{' '}
              {selected.receiptId} remain saved. Printing is paused. Do not
              record this payment again.
            </p>
            <div className="rcp-warning-facts">
              <span>
                Pending print jobs <b>1</b>
              </span>
              <span>
                Waiting receipt <b>{selected.receiptId}</b>
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="rcp-grid">
        <div className="rcp-left-col">
          <section className="card rcp-card">
            <h2>Select a receipt</h2>

            <div className="rcp-field">
              <label htmlFor="receipt-reference">Receipt reference</label>
              <select
                id="receipt-reference"
                value={selected.receiptId}
                onChange={(e) => selectReceipt(e.target.value)}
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
                disabled={printLocked}
                aria-disabled={printLocked}
                aria-describedby={
                  printLocked ? 'printer-unavailable-note' : undefined
                }
              >
                <Printer size={15} aria-hidden="true" />
                <span>Print original</span>
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handleReprintCopy}
                disabled={printLocked}
                aria-disabled={printLocked}
                aria-describedby={
                  printLocked ? 'printer-unavailable-note' : undefined
                }
              >
                <Copy size={15} aria-hidden="true" />
                <span>Reprint copy</span>
              </button>
            </div>
          </section>

          <section className="card rcp-card" aria-labelledby="office-printer-heading">
            <div className="rcp-card-head">
              <h2 id="office-printer-heading">Office printer</h2>
              <span className={statusClass} aria-live="polite">
                {statusLabel}
              </span>
            </div>

            <div className="rcp-device-box">
              <span
                className={`rcp-bt-icon${isUnavailable ? ' rcp-bt-icon-off' : ''}`}
              >
                <Bluetooth size={16} aria-hidden="true" />
              </span>
              <div>
                <b>HSL Office Printer 01</b>
                <small>58 mm thermal · Office device</small>
              </div>
            </div>

            <div className="rcp-meta-rows">
              <div>
                <span>Connection</span>
                <b>
                  {isUnavailable
                    ? reconnecting
                      ? 'Disconnected · Trying again'
                      : 'Disconnected'
                    : 'Paired · Ready'}
                </b>
              </div>
              <div>
                <span>Last printed</span>
                <b>{LAST_PRINTED}</b>
              </div>
            </div>

            {isUnavailable ? (
              <>
                <div className="rcp-btn-row">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => attemptReconnect('success')}
                    disabled={reconnecting}
                  >
                    {reconnecting ? 'Reconnecting...' : 'Reconnect'}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => window.print()}
                    disabled
                    aria-disabled="true"
                    aria-describedby="printer-unavailable-note"
                  >
                    Test print
                  </button>
                </div>
                <button
                  type="button"
                  className="rcp-fail-attempt"
                  onClick={() => attemptReconnect('fail')}
                  disabled={reconnecting}
                >
                  Simulate failed reconnect
                </button>
                <p className="rcp-sim-note">
                  Simulated status only. No printer or Bluetooth device is
                  contacted, and no payment is created.
                </p>
                {unavailablePhase === 'failed' && (
                  <p className="rcp-fail-note" role="alert">
                    Reconnect failed. HSL Office Printer 01 is still
                    unavailable. {selected.paymentId} and {selected.receiptId}{' '}
                    were not changed.
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="rcp-btn-row">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleConnectedReconnect}
                    disabled={connectedStatus === 'Reconnecting...'}
                  >
                    {connectedStatus === 'Reconnecting...'
                      ? 'Reconnecting...'
                      : 'Reconnect'}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => window.print()}
                  >
                    Test print
                  </button>
                </div>
                <p className="rcp-sim-note">
                  Simulated office printer. No device is contacted.
                </p>
                <Link className="rcp-unavailable-link" to={unavailablePath}>
                  Preview office printer unavailable
                </Link>
              </>
            )}
          </section>

          {isUnavailable ? null : (
            <div className="rcp-green-banner">
              <span className="rcp-green-icon" aria-hidden="true">
                ⓘ
              </span>
              <div>
                <b>A reprint is not a new payment</b>
                <p>
                  Keep {selected.paymentId} and {selected.receiptId} unchanged.
                  The copy is marked REPRINT; the amount and loan balance remain
                  unchanged.
                </p>
              </div>
            </div>
          )}
        </div>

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
