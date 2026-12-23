import React, { useEffect, useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router';
import {
  ArrowLeft,
  WifiOff,
  Home,
  Users,
  Wallet,
  Handshake,
  User,
  Check,
  Clock,
  Receipt,
  AlertTriangle,
  AlertCircle,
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
  readDemoPaymentsStore,
} from '../data/demoPaymentsStorage';
import './PendingSyncPayment.css';

type PendingSyncLookupOutcome =
  | { status: 'found'; payment: DemoSavedPayment; pendingCount: number }
  | { status: 'missing'; reason: string; pendingCount: number }
  | { status: 'storage_error'; reason: string; pendingCount: number };

function resolveTransactionId(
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
    const raw = (locationState as { transactionId?: unknown }).transactionId;
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return raw.trim();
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

const PendingSyncPayment: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Read-only lookup from existing M14 demo payment store (never creates a payment)
  const lookup = useMemo<PendingSyncLookupOutcome>(() => {
    const storeResult = readDemoPaymentsStore();
    if (!storeResult.ok) {
      return {
        status: 'storage_error',
        reason: storeResult.message,
        pendingCount: 0,
      };
    }

    const pendingCount = storeResult.store.payments.filter(
      (item) => !item.syncedToServer
    ).length;

    const targetTxnId = resolveTransactionId(searchParams, location.state);
    if (!targetTxnId) {
      return {
        status: 'missing',
        reason:
          'No saved payment transaction reference was found. Record a payment or select a saved payment first.',
        pendingCount,
      };
    }

    const matchResult = findSavedDemoPayment(targetTxnId);
    if (!matchResult.ok) {
      return {
        status: 'storage_error',
        reason: matchResult.message,
        pendingCount,
      };
    }

    if (!matchResult.payment) {
      return {
        status: 'missing',
        reason: `No locally saved payment matched reference ${targetTxnId}.`,
        pendingCount,
      };
    }

    return {
      status: 'found',
      payment: matchResult.payment,
      pendingCount,
    };
  }, [searchParams, location.state]);

  // Preserve active transaction reference across browser refreshes
  useEffect(() => {
    if (lookup.status !== 'found') return;
    try {
      sessionStorage.setItem(LAST_SAVED_TXN_KEY, lookup.payment.transactionId);
    } catch {
      // Ignore sessionStorage write errors
    }
  }, [lookup]);

  const handleBack = () => {
    if (lookup.status === 'found') {
      navigate(
        `/mobile/payments/success?txn=${encodeURIComponent(lookup.payment.transactionId)}`,
        {
          replace: true,
          state: { transactionId: lookup.payment.transactionId },
        }
      );
      return;
    }
    navigate('/mobile/payments/record', { replace: true });
  };

  const handleViewSavedReceipt = () => {
    if (lookup.status !== 'found') return;
    try {
      sessionStorage.setItem(LAST_SAVED_TXN_KEY, lookup.payment.transactionId);
    } catch {
      // Ignore storage errors
    }
    navigate(
      `/mobile/payments/receipt?txn=${encodeURIComponent(lookup.payment.transactionId)}`,
      {
        state: { transactionId: lookup.payment.transactionId },
      }
    );
  };

  const handleContinueCollections = () => {
    try {
      sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
      sessionStorage.removeItem(LAST_SAVED_TXN_KEY);
    } catch {
      // Ignore cleanup errors
    }
    navigate('/mobile/payments/record', { replace: true });
  };

  const pendingBannerLabel =
    lookup.pendingCount === 1
      ? 'Offline · 1 payment pending sync on this device'
      : `Offline · ${lookup.pendingCount} payments pending sync on this device`;

  // Safe fallback for missing or invalid transaction references
  if (lookup.status !== 'found') {
    return (
      <div className="m17-mobile-viewport">
        <div className="m17-mobile-frame">
          <header className="m17-header">
            <button
              type="button"
              className="m17-back-btn"
              onClick={handleContinueCollections}
              aria-label="Go to record payment"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="m17-header-title-box">
              <h1>Saved on this device</h1>
              <span className="m17-header-subtitle">Local pending-sync queue</span>
            </div>
          </header>

          <div className="m17-offline-banner" role="status">
            <WifiOff size={15} className="m17-offline-icon" aria-hidden="true" />
            <span>{pendingBannerLabel}</span>
          </div>

          <nav className="m17-stepper" aria-label="Payment steps">
            <div className="m17-step m17-step-completed">
              <span className="m17-step-check" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="m17-step-label">Amount</span>
            </div>
            <div className="m17-step m17-step-completed">
              <span className="m17-step-check" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="m17-step-label">Review</span>
            </div>
            <div className="m17-step m17-step-active" aria-current="step">
              <span className="m17-step-num">3</span>
              <span className="m17-step-label">Receipt</span>
              <div className="m17-step-line" />
            </div>
          </nav>

          <main className="m17-content m17-empty-state">
            <div className="m17-empty-card">
              <AlertCircle size={36} className="m17-empty-icon" aria-hidden="true" />
              <h2>
                {lookup.status === 'storage_error'
                  ? 'Unable to read saved payment'
                  : 'Saved payment not found'}
              </h2>
              <p>{lookup.reason}</p>
              <button
                type="button"
                className="m17-primary-btn m17-full-btn"
                onClick={handleContinueCollections}
              >
                Continue collections
              </button>
            </div>
          </main>

          <footer className="m17-bottom-nav" aria-label="Mobile navigation">
            <Link to="/mobile" className="m17-nav-item" onClick={handleContinueCollections}>
              <Home size={20} />
              <span>Home</span>
            </Link>
            <Link to="/admin/customers" className="m17-nav-item">
              <Users size={20} />
              <span>Customers</span>
            </Link>
            <Link
              to="/mobile/payments/record"
              className="m17-nav-item m17-nav-active"
              onClick={handleContinueCollections}
            >
              <div className="m17-nav-icon-wrap">
                <Wallet size={19} />
              </div>
              <span>Collections</span>
            </Link>
            <Link to="/admin/loans" className="m17-nav-item">
              <Handshake size={20} />
              <span>Recovery</span>
            </Link>
            <Link to="/admin/dashboard" className="m17-nav-item">
              <User size={20} />
              <span>Profile</span>
            </Link>
            <div className="m17-home-indicator" aria-hidden="true" />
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
  const isPendingSync = !payment.syncedToServer;
  const statusLabel = isPendingSync
    ? 'Pending synchronization (Local demo)'
    : 'Synchronized';

  return (
    <div className="m17-mobile-viewport">
      <div className="m17-mobile-frame">
        {/* Mobile Header */}
        <header className="m17-header">
          <button
            type="button"
            className="m17-back-btn"
            onClick={handleBack}
            aria-label="Back to payment saved"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="m17-header-title-box">
            <h1>Saved on this device</h1>
            <span className="m17-header-subtitle">Local collection record</span>
          </div>
          <span className="m17-amber-chip">
            {isPendingSync ? 'Pending sync' : 'Synced'}
          </span>
        </header>

        {/* Offline Status Banner with Pending-Sync Count */}
        <div className="m17-offline-banner" role="status">
          <WifiOff size={15} className="m17-offline-icon" aria-hidden="true" />
          <span>{pendingBannerLabel}</span>
        </div>

        {/* 3-Step Payment Progress Indicator with Receipt Active */}
        <nav className="m17-stepper" aria-label="Payment steps">
          <div className="m17-step m17-step-completed">
            <span className="m17-step-check" aria-hidden="true">
              <Check size={12} strokeWidth={3} />
            </span>
            <span className="m17-step-label">Amount</span>
          </div>
          <div className="m17-step m17-step-completed">
            <span className="m17-step-check" aria-hidden="true">
              <Check size={12} strokeWidth={3} />
            </span>
            <span className="m17-step-label">Review</span>
          </div>
          <div className="m17-step m17-step-active" aria-current="step">
            <span className="m17-step-num">3</span>
            <span className="m17-step-label">Receipt</span>
            <div className="m17-step-line" />
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="m17-content">
          {/* Amber Pending-Sync Hero Card */}
          <section className="m17-hero-card" aria-label="Pending sync payment summary">
            <div className="m17-status-row">
              <span className="m17-status-badge">
                <Clock size={13} aria-hidden="true" />
                <span>{statusLabel}</span>
              </span>
            </div>

            <div className="m17-hero-amount">LKR {payment.formattedAmount}</div>

            <div className="m17-hero-sub">
              {payment.customerName} · {payment.customerId}
            </div>

            <div className="m17-hero-meta">
              <span>{payment.method}</span>
              <span>·</span>
              <span>{formattedDateTime}</span>
            </div>
          </section>

          {/* Details Card */}
          <section className="m17-details-card" aria-label="Saved payment details">
            <div className="m17-detail-row">
              <span className="m17-detail-label">Customer</span>
              <b className="m17-detail-val">
                {payment.customerName} ({payment.customerId})
              </b>
            </div>
            <div className="m17-detail-row">
              <span className="m17-detail-label">Loan reference</span>
              <b className="m17-detail-val">{payment.loanId}</b>
            </div>
            <div className="m17-detail-row">
              <span className="m17-detail-label">New balance</span>
              <b className="m17-detail-val m17-balance-val">
                LKR {formatLkrAmount(payment.remainingBalance)}
              </b>
            </div>

            <div className="m17-card-divider" />

            <div className="m17-detail-row">
              <span className="m17-detail-label">Original receipt</span>
              <b className="m17-detail-val m17-mono">{receiptNumber}</b>
            </div>
            <div className="m17-detail-row">
              <span className="m17-detail-label">Transaction ID</span>
              <b className="m17-detail-val m17-mono">{payment.transactionId}</b>
            </div>
            <div className="m17-detail-row">
              <span className="m17-detail-label">Sync state</span>
              <span className="m17-inline-amber">
                {payment.isLocalDemoOnly && isPendingSync
                  ? 'Local demo · Not synced to server'
                  : statusLabel}
              </span>
            </div>
          </section>

          {/* Advisory Notice: Stored Locally, Do Not Re-Enter */}
          <aside className="m17-warning-card" aria-label="Do not re-enter payment notice">
            <div className="m17-warning-head">
              <AlertTriangle size={16} aria-hidden="true" />
              <strong>Stored locally — do not enter this payment again</strong>
            </div>
            <p>
              This collection is safely saved on your device under{' '}
              <code>{DEMO_PAYMENTS_STORAGE_KEY}</code> and is waiting to sync. Recording it
              again is unnecessary. No server synchronization has occurred in this frontend demo.
            </p>
          </aside>

          {/* Action Buttons */}
          <div className="m17-actions">
            <button
              type="button"
              className="m17-primary-btn"
              onClick={handleViewSavedReceipt}
            >
              <Receipt size={18} aria-hidden="true" />
              <span>View saved receipt</span>
            </button>

            <button
              type="button"
              className="m17-secondary-btn"
              onClick={handleContinueCollections}
            >
              Continue collections
            </button>
          </div>
        </main>

        {/* Five-Tab Mobile Bottom Navigation */}
        <footer className="m17-bottom-nav" aria-label="Mobile navigation">
          <Link to="/mobile" className="m17-nav-item" onClick={handleContinueCollections}>
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link to="/admin/customers" className="m17-nav-item">
            <Users size={20} />
            <span>Customers</span>
          </Link>
          <Link
            to="/mobile/payments/record"
            className="m17-nav-item m17-nav-active"
            onClick={handleContinueCollections}
          >
            <div className="m17-nav-icon-wrap">
              <Wallet size={19} />
            </div>
            <span>Collections</span>
          </Link>
          <Link to="/admin/loans" className="m17-nav-item">
            <Handshake size={20} />
            <span>Recovery</span>
          </Link>
          <Link to="/admin/dashboard" className="m17-nav-item">
            <User size={20} />
            <span>Profile</span>
          </Link>
          <div className="m17-home-indicator" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
};

export default PendingSyncPayment;
