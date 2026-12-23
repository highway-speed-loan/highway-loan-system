import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router';
import {
  WifiOff,
  Home,
  Users,
  Wallet,
  Handshake,
  User,
  Check,
  Receipt,
  AlertCircle,
  Info,
  X,
  HardDrive,
} from 'lucide-react';
import { PAYMENT_DRAFT_KEY } from './RecordPayment';
import {
  type DemoSavedPayment,
  DEMO_PAYMENTS_STORAGE_KEY,
  LAST_SAVED_TXN_KEY,
  deriveReceiptId,
  findSavedDemoPayment,
  formatLkrAmount,
  formatSavedPaymentDateTime,
} from '../data/demoPaymentsStorage';
import './PaymentSuccess.css';

type LookupOutcome =
  | { status: 'found'; payment: DemoSavedPayment }
  | { status: 'missing'; reason: string }
  | { status: 'storage_error'; reason: string };

function resolveTargetTransactionId(
  searchParams: URLSearchParams,
  locationState: unknown
): string | null {
  const fromQuery = searchParams.get('txn');
  if (fromQuery && fromQuery.trim().length > 0) {
    return fromQuery.trim();
  }

  if (
    locationState &&
    typeof locationState === 'object' &&
    'transactionId' in locationState
  ) {
    const stateTxn = (locationState as { transactionId?: unknown }).transactionId;
    if (typeof stateTxn === 'string' && stateTxn.trim().length > 0) {
      return stateTxn.trim();
    }
  }

  try {
    const fromSession = sessionStorage.getItem(LAST_SAVED_TXN_KEY);
    if (fromSession && fromSession.trim().length > 0) {
      return fromSession.trim();
    }
  } catch {
    // Ignore sessionStorage read errors
  }

  return null;
}

const PaymentSuccess: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Read-only lookup of the transaction already saved by M14 (never creates a new payment)
  const lookup = useMemo<LookupOutcome>(() => {
    const targetTxnId = resolveTargetTransactionId(searchParams, location.state);
    if (!targetTxnId) {
      return {
        status: 'missing',
        reason:
          'No saved payment transaction reference was found. Please record a payment first.',
      };
    }

    const result = findSavedDemoPayment(targetTxnId);
    if (!result.ok) {
      return {
        status: 'storage_error',
        reason: result.message,
      };
    }

    if (!result.payment) {
      return {
        status: 'missing',
        reason: `No locally saved payment matched reference ${targetTxnId}.`,
      };
    }

    return {
      status: 'found',
      payment: result.payment,
    };
  }, [searchParams, location.state]);

  const [showReceiptNotice, setShowReceiptNotice] = useState<boolean>(false);

  const handleBackToDailyCollections = () => {
    try {
      sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
      sessionStorage.removeItem(LAST_SAVED_TXN_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    navigate('/mobile/payments/record', { replace: true });
  };

  // Safe guard UI when transaction is missing or storage cannot be read
  if (lookup.status !== 'found') {
    return (
      <div className="m15-mobile-viewport">
        <div className="m15-mobile-frame">
          <header className="m15-header">
            <div className="m15-header-title-box">
              <h1>Payment saved</h1>
              <span className="m15-header-subtitle">Saved record unavailable</span>
            </div>
          </header>

          <div className="m15-offline-banner" role="status">
            <WifiOff size={15} className="m15-offline-icon" aria-hidden="true" />
            <span>Offline · Local device storage · Pending sync</span>
          </div>

          <main className="m15-content m15-empty-state">
            <div className="m15-empty-card">
              <AlertCircle size={36} className="m15-empty-icon" aria-hidden="true" />
              <h2>
                {lookup.status === 'storage_error'
                  ? 'Unable to read saved payment'
                  : 'Saved payment not found'}
              </h2>
              <p>{lookup.reason}</p>
              <button
                type="button"
                className="m15-primary-btn m15-full-btn"
                onClick={handleBackToDailyCollections}
              >
                Back to daily collections
              </button>
            </div>
          </main>

          <footer className="m15-bottom-nav" aria-label="Mobile navigation">
            <Link to="/mobile" className="m15-nav-item">
              <Home size={20} />
              <span>Home</span>
            </Link>
            <Link to="/admin/customers" className="m15-nav-item">
              <Users size={20} />
              <span>Customers</span>
            </Link>
            <Link to="/mobile/payments/record" className="m15-nav-item m15-nav-active">
              <div className="m15-nav-icon-wrap">
                <Wallet size={19} />
              </div>
              <span>Collections</span>
            </Link>
            <Link to="/admin/loans" className="m15-nav-item">
              <Handshake size={20} />
              <span>Recovery</span>
            </Link>
            <Link to="/admin/dashboard" className="m15-nav-item">
              <User size={20} />
              <span>Profile</span>
            </Link>
            <div className="m15-home-indicator" aria-hidden="true" />
          </footer>
        </div>
      </div>
    );
  }

  const { payment } = lookup;
  const receiptNumber = deriveReceiptId(payment.transactionId, payment.receiptId);
  const formattedDateTime = formatSavedPaymentDateTime(
    payment.paymentDate,
    payment.savedAtIso
  );

  return (
    <div className="m15-mobile-viewport">
      <div className="m15-mobile-frame">
        {/* Top Header */}
        <header className="m15-header">
          <div className="m15-header-title-box">
            <h1>Payment saved</h1>
            <span className="m15-header-subtitle">Saved locally on this device · Demo</span>
          </div>
          <span className="m15-pending-sync-chip">Pending sync</span>
        </header>

        {/* Offline / Local Status Banner */}
        <div className="m15-offline-banner" role="status">
          <WifiOff size={15} className="m15-offline-icon" aria-hidden="true" />
          <span>Offline · Saved locally on this device · Pending synchronization</span>
        </div>

        {/* Main Content Area */}
        <main className="m15-content">
          {/* Temporary M16 View Receipt Notice */}
          {showReceiptNotice && (
            <div className="m15-receipt-notice" role="status" aria-live="polite">
              <div className="m15-receipt-notice-head">
                <div className="m15-receipt-notice-title">
                  <Info size={16} aria-hidden="true" />
                  <b>M16 Digital Receipt coming next</b>
                </div>
                <button
                  type="button"
                  className="m15-notice-close"
                  onClick={() => setShowReceiptNotice(false)}
                  aria-label="Dismiss receipt notice"
                >
                  <X size={15} />
                </button>
              </div>
              <p>
                Receipt <b>{receiptNumber}</b> for <b>LKR {payment.formattedAmount}</b> (
                {payment.customerName} · {payment.method}) is safely stored under transaction{' '}
                <b>{payment.transactionId}</b>. Digital receipt preview and printing will be added
                in module M16.
              </p>
            </div>
          )}

          {/* Green Success Hero Card */}
          <section className="m15-success-card" aria-label="Payment recorded confirmation">
            <div className="m15-check-circle" aria-hidden="true">
              <Check size={28} strokeWidth={3} />
            </div>

            <h2 className="m15-recorded-heading">Payment recorded</h2>

            <div className="m15-hero-amount">LKR {payment.formattedAmount}</div>

            <div className="m15-hero-sub">
              {payment.customerName} · {payment.method}
            </div>
          </section>

          {/* Charcoal Reference & Balance Strip */}
          <section className="m15-charcoal-card" aria-label="Receipt and balance overview">
            <div className="m15-charcoal-row">
              <div>
                <small className="m15-charcoal-label">RECEIPT NUMBER</small>
                <div className="m15-charcoal-val m15-mono">{receiptNumber}</div>
              </div>
              <span className="m15-loan-pill">{payment.loanId}</span>
            </div>
            <div className="m15-charcoal-divider" />
            <div className="m15-charcoal-row">
              <span className="m15-charcoal-muted">New balance</span>
              <strong className="m15-charcoal-balance">
                LKR {formatLkrAmount(payment.remainingBalance)}
              </strong>
            </div>
          </section>

          {/* White Transaction Breakdown Card */}
          <section className="m15-details-card" aria-label="Saved payment details">
            <div className="m15-detail-row">
              <span className="m15-detail-label">Customer ID</span>
              <b className="m15-detail-val">{payment.customerId}</b>
            </div>
            <div className="m15-detail-row">
              <span className="m15-detail-label">Loan reference</span>
              <b className="m15-detail-val">{payment.loanId}</b>
            </div>
            <div className="m15-detail-row">
              <span className="m15-detail-label">Payment date &amp; time</span>
              <b className="m15-detail-val">{formattedDateTime}</b>
            </div>

            <div className="m15-card-divider" />

            <div className="m15-detail-row">
              <span className="m15-detail-label">Previous balance</span>
              <b className="m15-detail-val">LKR {formatLkrAmount(payment.originalBalance)}</b>
            </div>
            <div className="m15-detail-row">
              <span className="m15-detail-label">New balance</span>
              <b className="m15-detail-val m15-new-balance">
                LKR {formatLkrAmount(payment.remainingBalance)}
              </b>
            </div>

            <div className="m15-card-divider" />

            <div className="m15-detail-row">
              <span className="m15-detail-label">Receipt number</span>
              <b className="m15-detail-val m15-mono">{receiptNumber}</b>
            </div>
            <div className="m15-detail-row">
              <span className="m15-detail-label">Transaction ID</span>
              <b className="m15-detail-val m15-mono">{payment.transactionId}</b>
            </div>
            <div className="m15-detail-row">
              <span className="m15-detail-label">Sync status</span>
              <span className="m15-sync-badge">Saved locally · Pending sync</span>
            </div>
          </section>

          {/* Local Demo & Pending Sync Disclosure */}
          <aside className="m15-demo-notice" aria-label="Local demo storage disclosure">
            <div className="m15-demo-notice-head">
              <HardDrive size={15} aria-hidden="true" />
              <strong>Local demo payment · Pending server sync</strong>
            </div>
            <p>
              Saved in browser storage (<code>{DEMO_PAYMENTS_STORAGE_KEY}</code>). No server or
              payment gateway is connected, and historical admin records remain unchanged.
            </p>
          </aside>

          {/* Action Buttons */}
          <div className="m15-actions">
            <button
              type="button"
              className="m15-primary-btn"
              onClick={() => setShowReceiptNotice(true)}
            >
              <Receipt size={18} aria-hidden="true" />
              <span>View receipt</span>
            </button>

            <button
              type="button"
              className="m15-secondary-btn"
              onClick={handleBackToDailyCollections}
            >
              Back to daily collections
            </button>
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <footer className="m15-bottom-nav" aria-label="Mobile navigation">
          <Link
            to="/mobile"
            className="m15-nav-item"
            onClick={() => {
              try {
                sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
                sessionStorage.removeItem(LAST_SAVED_TXN_KEY);
              } catch {
                // Ignore cleanup failure
              }
            }}
          >
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link to="/admin/customers" className="m15-nav-item">
            <Users size={20} />
            <span>Customers</span>
          </Link>
          <Link
            to="/mobile/payments/record"
            className="m15-nav-item m15-nav-active"
            onClick={() => {
              try {
                sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
                sessionStorage.removeItem(LAST_SAVED_TXN_KEY);
              } catch {
                // Ignore cleanup failure
              }
            }}
          >
            <div className="m15-nav-icon-wrap">
              <Wallet size={19} />
            </div>
            <span>Collections</span>
          </Link>
          <Link to="/admin/loans" className="m15-nav-item">
            <Handshake size={20} />
            <span>Recovery</span>
          </Link>
          <Link to="/admin/dashboard" className="m15-nav-item">
            <User size={20} />
            <span>Profile</span>
          </Link>
          <div className="m15-home-indicator" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
};

export default PaymentSuccess;
