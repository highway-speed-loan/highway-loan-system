import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router';
import {
  ArrowLeft,
  WifiOff,
  Home,
  Users,
  Wallet,
  Handshake,
  User,
  Printer,
  Share2,
  Copy,
  AlertCircle,
  CheckCircle2,
  X,
  HardDrive,
} from 'lucide-react';
import { PAYMENT_DRAFT_KEY } from './RecordPayment';
import {
  type DemoReprintRequest,
  type DemoSavedPayment,
  DEMO_PAYMENTS_STORAGE_KEY,
  DEMO_REPRINT_REQUESTS_STORAGE_KEY,
  LAST_SAVED_TXN_KEY,
  deriveReceiptId,
  findDemoReprintRequest,
  findSavedDemoPayment,
  formatLkrAmount,
  formatSavedPaymentDateTime,
  requestDemoOfficeReprint,
} from '../data/demoPaymentsStorage';
import './MobileReceipt.css';

type ReceiptLookupOutcome =
  | { status: 'found'; payment: DemoSavedPayment }
  | { status: 'missing'; reason: string }
  | { status: 'storage_error'; reason: string };

interface ShareFeedback {
  kind: 'shared' | 'copied' | 'manual' | 'cancelled';
  message: string;
  fallbackText?: string;
}

function resolveReceiptLookupTargets(
  searchParams: URLSearchParams,
  locationState: unknown
): { transactionId?: string; receiptId?: string } {
  const fromTxnQuery = searchParams.get('txn');
  const fromReceiptQuery = searchParams.get('receipt');

  let stateTxn: string | undefined;
  if (
    locationState &&
    typeof locationState === 'object' &&
    'transactionId' in locationState
  ) {
    const raw = (locationState as { transactionId?: unknown }).transactionId;
    if (typeof raw === 'string' && raw.trim().length > 0) {
      stateTxn = raw.trim();
    }
  }

  let sessionTxn: string | undefined;
  try {
    const raw = sessionStorage.getItem(LAST_SAVED_TXN_KEY);
    if (raw && raw.trim().length > 0) {
      sessionTxn = raw.trim();
    }
  } catch {
    // Ignore sessionStorage read errors
  }

  const transactionId =
    (fromTxnQuery && fromTxnQuery.trim()) || stateTxn || sessionTxn || undefined;
  const receiptId =
    (fromReceiptQuery && fromReceiptQuery.trim()) || undefined;

  return { transactionId, receiptId };
}

const MobileReceipt: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Read-only lookup from M14 local demo repository (never creates a payment)
  const lookup = useMemo<ReceiptLookupOutcome>(() => {
    const targets = resolveReceiptLookupTargets(searchParams, location.state);
    if (!targets.transactionId && !targets.receiptId) {
      return {
        status: 'missing',
        reason:
          'No saved payment receipt reference was provided. Please record a payment or open a saved confirmation first.',
      };
    }

    const result = findSavedDemoPayment(
      targets.transactionId,
      undefined,
      targets.receiptId
    );
    if (!result.ok) {
      return {
        status: 'storage_error',
        reason: result.message,
      };
    }

    if (!result.payment) {
      return {
        status: 'missing',
        reason: `No locally saved receipt matched ${targets.receiptId || targets.transactionId}.`,
      };
    }

    return {
      status: 'found',
      payment: result.payment,
    };
  }, [searchParams, location.state]);

  // Keep sessionStorage aligned so browser refresh preserves receipt context
  useEffect(() => {
    if (lookup.status !== 'found') return;
    try {
      sessionStorage.setItem(LAST_SAVED_TXN_KEY, lookup.payment.transactionId);
    } catch {
      // Ignore sessionStorage write errors
    }
  }, [lookup]);

  const initialReprintState = useMemo<{
    request: DemoReprintRequest | null;
    error: string | null;
  }>(() => {
    if (lookup.status !== 'found') {
      return { request: null, error: null };
    }
    const receiptId = deriveReceiptId(
      lookup.payment.transactionId,
      lookup.payment.receiptId
    );
    const found = findDemoReprintRequest(receiptId, lookup.payment.transactionId);
    if (!found.ok) {
      return { request: null, error: found.message };
    }
    return { request: found.request, error: null };
  }, [lookup]);

  const [isOfficeCopyPreview, setIsOfficeCopyPreview] = useState<boolean>(false);
  const [shareFeedback, setShareFeedback] = useState<ShareFeedback | null>(null);
  const [reprintRequest, setReprintRequest] = useState<DemoReprintRequest | null>(
    initialReprintState.request
  );
  const [reprintError, setReprintError] = useState<string | null>(
    initialReprintState.error
  );
  const [reprintNotice, setReprintNotice] = useState<string | null>(null);

  const handleBackToSuccess = () => {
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

  const handleRecordNew = () => {
    try {
      sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
      sessionStorage.removeItem(LAST_SAVED_TXN_KEY);
    } catch {
      // Ignore cleanup errors
    }
    navigate('/mobile/payments/record', { replace: true });
  };

  // Safe guard UI when receipt is missing or storage cannot be read
  if (lookup.status !== 'found') {
    return (
      <div className="m16-mobile-viewport">
        <div className="m16-mobile-frame">
          <header className="m16-header">
            <button
              type="button"
              className="m16-back-btn"
              onClick={handleRecordNew}
              aria-label="Go to record payment"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="m16-header-title-box">
              <h1>Payment receipt</h1>
              <span className="m16-header-subtitle">Receipt unavailable</span>
            </div>
          </header>

          <div className="m16-offline-banner" role="status">
            <WifiOff size={15} className="m16-offline-icon" aria-hidden="true" />
            <span>Offline · Local device storage · Pending sync</span>
          </div>

          <main className="m16-content m16-empty-state">
            <div className="m16-empty-card">
              <AlertCircle size={36} className="m16-empty-icon" aria-hidden="true" />
              <h2>
                {lookup.status === 'storage_error'
                  ? 'Unable to load receipt'
                  : 'Receipt not found'}
              </h2>
              <p>{lookup.reason}</p>
              <button
                type="button"
                className="m16-primary-btn m16-full-btn"
                onClick={handleRecordNew}
              >
                Go to Record payment →
              </button>
            </div>
          </main>

          <footer className="m16-bottom-nav" aria-label="Mobile navigation">
            <Link to="/mobile" className="m16-nav-item">
              <Home size={20} />
              <span>Home</span>
            </Link>
            <Link to="/admin/customers" className="m16-nav-item">
              <Users size={20} />
              <span>Customers</span>
            </Link>
            <Link to="/mobile/payments/record" className="m16-nav-item m16-nav-active">
              <div className="m16-nav-icon-wrap">
                <Wallet size={19} />
              </div>
              <span>Collections</span>
            </Link>
            <Link to="/admin/loans" className="m16-nav-item">
              <Handshake size={20} />
              <span>Recovery</span>
            </Link>
            <Link to="/admin/dashboard" className="m16-nav-item">
              <User size={20} />
              <span>Profile</span>
            </Link>
            <div className="m16-home-indicator" aria-hidden="true" />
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
  const collectorLabel = payment.collectedBy?.trim() || 'Field officer (Local demo)';

  // Single-receipt summary only — never exposes unrelated customer data
  const buildSingleReceiptShareText = (): string =>
    [
      'Highway Speed Loan — Payment Receipt (Local Demo)',
      `Receipt: ${receiptNumber}`,
      `Transaction: ${payment.transactionId}`,
      `Customer: ${payment.customerName} (${payment.customerId})`,
      `Loan: ${payment.loanId}`,
      `Amount: LKR ${payment.formattedAmount} (${payment.method})`,
      `Date: ${formattedDateTime}`,
      `Previous balance: LKR ${formatLkrAmount(payment.originalBalance)}`,
      `Remaining balance: LKR ${formatLkrAmount(payment.remainingBalance)}`,
      `Collector: ${collectorLabel}`,
      'Status: Saved locally · Pending sync',
    ].join('\n');

  const handleOpenOfficeCopy = () => {
    setIsOfficeCopyPreview(true);
  };

  const handlePrintOfficeCopy = () => {
    window.print();
  };

  const handleShareReceipt = async () => {
    const shareText = buildSingleReceiptShareText();

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Highway Speed Loan Receipt ${receiptNumber}`,
          text: shareText,
        });
        setShareFeedback({
          kind: 'shared',
          message: `Receipt ${receiptNumber} shared via device share sheet.`,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          setShareFeedback({
            kind: 'cancelled',
            message: 'Share was cancelled. No changes were made.',
          });
          return;
        }
        // Fall through to clipboard/manual copy fallback
      }
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(shareText);
        setShareFeedback({
          kind: 'copied',
          message: `Receipt ${receiptNumber} copied to clipboard for sharing.`,
        });
        return;
      } catch {
        // Fall through to safe manual copy box
      }
    }

    setShareFeedback({
      kind: 'manual',
      message: 'Web Share and clipboard access are unavailable. Copy this single receipt summary below:',
      fallbackText: shareText,
    });
  };

  const handleRequestOfficeReprint = () => {
    const result = requestDemoOfficeReprint(payment);
    if (result.status === 'requested') {
      setReprintRequest(result.request);
      setReprintError(null);
      setReprintNotice(
        `Local demo reprint request ${result.request.requestId} queued for ${receiptNumber}. No new payment was created.`
      );
    } else if (result.status === 'already_requested') {
      setReprintRequest(result.request);
      setReprintError(null);
      setReprintNotice(
        `Office reprint request ${result.request.requestId} is already queued locally for ${receiptNumber}.`
      );
    } else {
      setReprintError(result.message);
      setReprintNotice(null);
    }
  };

  return (
    <div className="m16-mobile-viewport">
      <div className="m16-mobile-frame">
        {/* Top Header */}
        <header className="m16-header">
          <button
            type="button"
            className="m16-back-btn"
            onClick={handleBackToSuccess}
            aria-label="Back to payment saved screen"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="m16-header-title-box">
            <h1>Payment receipt</h1>
            <span className="m16-header-subtitle">
              {isOfficeCopyPreview ? 'Office copy print preview' : 'Digital demo receipt'}
            </span>
          </div>
          <Link
            to={`/mobile/payments/pending-sync?txn=${encodeURIComponent(payment.transactionId)}`}
            state={{ transactionId: payment.transactionId }}
            className="m16-pending-sync-chip"
            aria-label="View pending sync details"
          >
            Pending sync
          </Link>
        </header>

        {/* Offline / Local Status Banner */}
        <div className="m16-offline-banner" role="status">
          <WifiOff size={15} className="m16-offline-icon" aria-hidden="true" />
          <span>Offline · Saved locally on this device · Pending sync</span>
        </div>

        {/* Main Content Area */}
        <main className="m16-content">
          {/* Office Copy Print Preview Control Bar */}
          {isOfficeCopyPreview && (
            <section className="m16-office-bar" aria-label="Office copy print controls">
              <div className="m16-office-bar-head">
                <div>
                  <strong>Office copy print preview</strong>
                  <p>Prints receipt {receiptNumber} only, marked as an Office Copy.</p>
                </div>
                <button
                  type="button"
                  className="m16-office-close"
                  onClick={() => setIsOfficeCopyPreview(false)}
                  aria-label="Exit office copy preview"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="m16-office-bar-actions">
                <button
                  type="button"
                  className="m16-primary-btn m16-compact-btn"
                  onClick={handlePrintOfficeCopy}
                >
                  <Printer size={16} aria-hidden="true" />
                  <span>Print office copy</span>
                </button>
                <button
                  type="button"
                  className="m16-secondary-btn m16-compact-btn"
                  onClick={() => setIsOfficeCopyPreview(false)}
                >
                  Close preview
                </button>
              </div>
            </section>
          )}

          {/* Printable Receipt Card (Only this card prints in @media print) */}
          <article
            className={`m16-receipt-card ${isOfficeCopyPreview ? 'm16-receipt-office-mode' : ''}`}
            aria-label="Payment receipt"
          >
            {/* Highway Speed Loan Branding */}
            <div className="m16-brand-top">
              <div className="m16-brand-row">
                <span className="m16-brand-mark" aria-hidden="true">
                  H
                </span>
                <div className="m16-brand-text">
                  <strong>HIGHWAY SPEED LOAN</strong>
                  <span>Colombo branch · 011 234 5678</span>
                </div>
              </div>

              <div className="m16-receipt-title-row">
                <span className="m16-receipt-doc-label">PAYMENT RECEIPT</span>
                <span className="m16-receipt-sync-tag">Local · Pending sync</span>
              </div>

              {isOfficeCopyPreview && (
                <div className="m16-office-stamp" role="status">
                  OFFICE COPY · SAME RECEIPT · NOT A NEW PAYMENT
                </div>
              )}
            </div>

            <div className="m16-dashed-divider" />

            {/* Receipt Reference & Amount Callout */}
            <div className="m16-ref-block">
              <div className="m16-ref-pair">
                <span>Receipt reference</span>
                <b className="m16-mono">{receiptNumber}</b>
              </div>
              <div className="m16-ref-pair">
                <span>Transaction ID</span>
                <b className="m16-mono">{payment.transactionId}</b>
              </div>
            </div>

            <div className="m16-amount-callout">
              <small>PAYMENT AMOUNT</small>
              <div className="m16-amount-figure">LKR {payment.formattedAmount}</div>
              <span className="m16-method-chip">{payment.method}</span>
            </div>

            <div className="m16-dashed-divider" />

            {/* Customer, Loan & Date Details */}
            <div className="m16-rows">
              <div className="m16-row">
                <span>Customer name</span>
                <b>{payment.customerName}</b>
              </div>
              <div className="m16-row">
                <span>Customer ID</span>
                <b>{payment.customerId}</b>
              </div>
              <div className="m16-row">
                <span>Loan ID</span>
                <b>{payment.loanId}</b>
              </div>
              <div className="m16-row">
                <span>Payment method</span>
                <b>{payment.method}</b>
              </div>
              <div className="m16-row">
                <span>Date &amp; time</span>
                <b>{formattedDateTime}</b>
              </div>
            </div>

            <div className="m16-dashed-divider" />

            {/* Balances & Collector */}
            <div className="m16-rows">
              <div className="m16-row">
                <span>Previous balance</span>
                <b>LKR {formatLkrAmount(payment.originalBalance)}</b>
              </div>
              <div className="m16-row">
                <span>Remaining balance</span>
                <b className="m16-remaining-val">
                  LKR {formatLkrAmount(payment.remainingBalance)}
                </b>
              </div>
              <div className="m16-row">
                <span>Collector</span>
                <b>{collectorLabel}</b>
              </div>
            </div>

            <div className="m16-dashed-divider" />

            {/* Receipt Footnote */}
            <p className="m16-receipt-footnote">
              Receipt {receiptNumber} · Transaction {payment.transactionId}. Saved locally on
              this device and pending synchronization. Every copy and reprint preserves the same
              receipt reference and creates no additional payment.
            </p>
          </article>

          {/* Share Feedback / Safe Manual Copy Box */}
          {shareFeedback && (
            <section className="m16-feedback-banner" role="status" aria-live="polite">
              <div className="m16-feedback-head">
                <div className="m16-feedback-title">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <b>Share status</b>
                </div>
                <button
                  type="button"
                  className="m16-feedback-close"
                  onClick={() => setShareFeedback(null)}
                  aria-label="Dismiss share message"
                >
                  <X size={15} />
                </button>
              </div>
              <p>{shareFeedback.message}</p>
              {shareFeedback.fallbackText && (
                <pre className="m16-share-fallback">{shareFeedback.fallbackText}</pre>
              )}
            </section>
          )}

          {/* Local Demo Reprint Request Status */}
          {(reprintRequest || reprintError || reprintNotice) && (
            <section
              className={`m16-reprint-panel ${reprintError ? 'm16-reprint-panel-error' : ''}`}
              role={reprintError ? 'alert' : 'status'}
              aria-live="polite"
            >
              <div className="m16-reprint-head">
                <strong>
                  {reprintError
                    ? 'Unable to save local reprint request'
                    : 'Local demo reprint request queued'}
                </strong>
                {reprintRequest && !reprintError && (
                  <span className="m16-reprint-badge">Pending sync</span>
                )}
              </div>
              <p>
                {reprintError ||
                  reprintNotice ||
                  `Request ${reprintRequest?.requestId} stored locally for ${receiptNumber}. No additional payment was recorded.`}
              </p>
            </section>
          )}

          {/* Local Demo Storage Disclosure */}
          <aside className="m16-demo-notice" aria-label="Local demo notice">
            <div className="m16-demo-notice-head">
              <HardDrive size={15} aria-hidden="true" />
              <strong>Locally saved demo receipt · Not synced</strong>
            </div>
            <p>
              Payment data is read from <code>{DEMO_PAYMENTS_STORAGE_KEY}</code> and reprint
              requests from <code>{DEMO_REPRINT_REQUESTS_STORAGE_KEY}</code>. Historical admin
              receipts are unchanged.
            </p>
          </aside>

          {/* Required Action Buttons */}
          <div className="m16-actions">
            <button
              type="button"
              className="m16-primary-btn"
              onClick={handleOpenOfficeCopy}
            >
              <Printer size={17} aria-hidden="true" />
              <span>Office copy</span>
            </button>

            <div className="m16-action-pair">
              <button
                type="button"
                className="m16-secondary-btn"
                onClick={handleShareReceipt}
              >
                <Share2 size={16} aria-hidden="true" />
                <span>Share</span>
              </button>

              <button
                type="button"
                className="m16-secondary-btn"
                onClick={handleRequestOfficeReprint}
              >
                <Copy size={16} aria-hidden="true" />
                <span>
                  {reprintRequest ? 'Reprint requested' : 'Request office reprint'}
                </span>
              </button>
            </div>
          </div>
        </main>

        {/* Five-Tab Mobile Bottom Navigation */}
        <footer className="m16-bottom-nav" aria-label="Mobile navigation">
          <Link to="/mobile" className="m16-nav-item" onClick={handleRecordNew}>
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link to="/admin/customers" className="m16-nav-item">
            <Users size={20} />
            <span>Customers</span>
          </Link>
          <Link
            to="/mobile/payments/record"
            className="m16-nav-item m16-nav-active"
            onClick={handleRecordNew}
          >
            <div className="m16-nav-icon-wrap">
              <Wallet size={19} />
            </div>
            <span>Collections</span>
          </Link>
          <Link to="/admin/loans" className="m16-nav-item">
            <Handshake size={20} />
            <span>Recovery</span>
          </Link>
          <Link to="/admin/dashboard" className="m16-nav-item">
            <User size={20} />
            <span>Profile</span>
          </Link>
          <div className="m16-home-indicator" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
};

export default MobileReceipt;
