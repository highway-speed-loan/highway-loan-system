import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router';
import {
  ArrowLeft,
  WifiOff,
  Home,
  Users,
  Wallet,
  Handshake,
  User,
  AlertCircle,
} from 'lucide-react';
import { type PaymentDraft, PAYMENT_DRAFT_KEY } from './RecordPayment';
import {
  ensureDraftIdentifiers,
  findSavedDemoPayment,
  LAST_SAVED_TXN_KEY,
  validatePaymentDraft,
} from '../data/demoPaymentsStorage';
import './ReviewPayment.css';

const ReviewPayment: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Retrieve draft from router state or sessionStorage
  const draft = useMemo<PaymentDraft | null>(() => {
    if (location.state && (location.state as { draft?: PaymentDraft }).draft) {
      return (location.state as { draft: PaymentDraft }).draft;
    }
    try {
      const stored = sessionStorage.getItem(PAYMENT_DRAFT_KEY);
      if (stored) {
        return JSON.parse(stored) as PaymentDraft;
      }
    } catch {
      // Storage read failure
    }
    return null;
  }, [location.state]);

  // Prevent backward navigation from re-submitting an already saved transaction
  const alreadySavedPayment = useMemo(() => {
    if (!draft) return null;
    const lookup = findSavedDemoPayment(draft.transactionId, draft.draftId);
    return lookup.ok ? lookup.payment : null;
  }, [draft]);

  // Guard against double-click submissions and surface validation errors
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  // Return to M12 preserving draft
  const handleEdit = () => {
    if (isConfirming) return;
    navigate('/mobile/payments/record', { state: { draft } });
  };

  // Confirm & save clicked — validate draft, stamp stable IDs, and navigate to M14
  const handleConfirm = () => {
    if (isConfirming || !draft || alreadySavedPayment) return;

    const validation = validatePaymentDraft(draft);
    if (!validation.valid) {
      setConfirmError(validation.reason);
      return;
    }

    setConfirmError(null);
    setIsConfirming(true);

    const confirmedDraft = ensureDraftIdentifiers(validation.draft);
    try {
      sessionStorage.setItem(PAYMENT_DRAFT_KEY, JSON.stringify(confirmedDraft));
    } catch {
      // Proceed with router state even if sessionStorage is restricted
    }

    navigate('/mobile/payments/saving', { state: { draft: confirmedDraft } });
  };

  // If this draft was already saved, prevent accidental duplicate re-submission
  if (alreadySavedPayment) {
    return (
      <div className="m13-mobile-viewport">
        <div className="m13-mobile-frame">
          <header className="m13-header">
            <div className="m13-header-title-box">
              <h1>Review payment</h1>
              <span className="m13-header-subtitle">Payment already recorded</span>
            </div>
          </header>

          <main className="m13-content m13-empty-state">
            <div className="m13-empty-card">
              <AlertCircle size={36} className="m13-empty-icon" aria-hidden="true" />
              <h2>Payment already saved</h2>
              <p>
                Transaction <strong>{alreadySavedPayment.transactionId}</strong> for{' '}
                <strong>{alreadySavedPayment.customerName}</strong> has already been recorded on
                this device.
              </p>
              <div className="m13-actions" style={{ width: '100%' }}>
                <button
                  type="button"
                  className="m13-primary-btn"
                  onClick={() => {
                    try {
                      sessionStorage.setItem(
                        LAST_SAVED_TXN_KEY,
                        alreadySavedPayment.transactionId
                      );
                      sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
                    } catch {
                      // Ignore storage errors
                    }
                    navigate(
                      `/mobile/payments/success?txn=${encodeURIComponent(alreadySavedPayment.transactionId)}`,
                      {
                        replace: true,
                        state: { transactionId: alreadySavedPayment.transactionId },
                      }
                    );
                  }}
                >
                  View payment success →
                </button>
                <button
                  type="button"
                  className="m13-secondary-btn"
                  onClick={() => {
                    try {
                      sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
                      sessionStorage.removeItem(LAST_SAVED_TXN_KEY);
                    } catch {
                      // Ignore storage errors
                    }
                    navigate('/mobile/payments/record', { replace: true });
                  }}
                >
                  Record new payment
                </button>
              </div>
            </div>
          </main>

          <footer className="m13-bottom-nav" aria-label="Mobile navigation">
            <Link to="/mobile" className="m13-nav-item">
              <Home size={20} />
              <span>Home</span>
            </Link>
            <Link to="/admin/customers" className="m13-nav-item">
              <Users size={20} />
              <span>Customers</span>
            </Link>
            <Link to="/mobile/payments/record" className="m13-nav-item m13-nav-active">
              <div className="m13-nav-icon-wrap">
                <Wallet size={19} />
              </div>
              <span>Collections</span>
            </Link>
            <Link to="/admin/loans" className="m13-nav-item">
              <Handshake size={20} />
              <span>Recovery</span>
            </Link>
            <Link to="/admin/dashboard" className="m13-nav-item">
              <User size={20} />
              <span>Profile</span>
            </Link>
            <div className="m13-home-indicator" aria-hidden="true" />
          </footer>
        </div>
      </div>
    );
  }

  // If draft is missing, show fallback guard screen with guidance
  if (!draft || !draft.amount || draft.amount <= 0) {
    return (
      <div className="m13-mobile-viewport">
        <div className="m13-mobile-frame">
          <header className="m13-header">
            <button
              type="button"
              className="m13-back-btn"
              onClick={() => navigate('/mobile/payments/record')}
              aria-label="Go to record payment"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="m13-header-title-box">
              <h1>Review payment</h1>
              <span className="m13-header-subtitle">Check the collection before saving</span>
            </div>
          </header>

          <main className="m13-content m13-empty-state">
            <div className="m13-empty-card">
              <AlertCircle size={36} className="m13-empty-icon" aria-hidden="true" />
              <h2>No active payment draft</h2>
              <p>
                No payment draft was found to review. Please enter the payment amount on the Record Payment screen first.
              </p>
              <button
                type="button"
                className="m13-primary-btn"
                onClick={() => navigate('/mobile/payments/record')}
              >
                Go to Record payment →
              </button>
            </div>
          </main>

          <footer className="m13-bottom-nav" aria-label="Mobile navigation">
            <Link to="/mobile" className="m13-nav-item">
              <Home size={20} />
              <span>Home</span>
            </Link>
            <Link to="/admin/customers" className="m13-nav-item">
              <Users size={20} />
              <span>Customers</span>
            </Link>
            <Link to="/mobile/payments/record" className="m13-nav-item m13-nav-active">
              <div className="m13-nav-icon-wrap">
                <Wallet size={19} />
              </div>
              <span>Collections</span>
            </Link>
            <Link to="/admin/loans" className="m13-nav-item">
              <Handshake size={20} />
              <span>Recovery</span>
            </Link>
            <Link to="/admin/dashboard" className="m13-nav-item">
              <User size={20} />
              <span>Profile</span>
            </Link>
            <div className="m13-home-indicator" aria-hidden="true" />
          </footer>
        </div>
      </div>
    );
  }

  // Format currency display
  const formattedAmount = draft.amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formattedShortAmount = draft.amount.toLocaleString('en-US');

  // Format date display (e.g. "21 Oct 2026")
  const displayDate = draft.date.includes('October')
    ? draft.date.replace('October', 'Oct')
    : draft.date;

  return (
    <div className="m13-mobile-viewport">
      <div className="m13-mobile-frame">
        {/* Top Header */}
        <header className="m13-header">
          <button
            type="button"
            className="m13-back-btn"
            onClick={handleEdit}
            aria-label="Return to edit payment"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="m13-header-title-box">
            <h1>Review payment</h1>
            <span className="m13-header-subtitle">Check the collection before saving</span>
          </div>
        </header>

        {/* Offline Status Banner */}
        <div className="m13-offline-banner" role="status">
          <WifiOff size={15} className="m13-offline-icon" aria-hidden="true" />
          <span>Offline · Will save on this device</span>
        </div>

        {/* 3-Step Progress Stepper (Step 2 active) */}
        <nav className="m13-stepper" aria-label="Payment steps">
          <div className="m13-step">
            <span className="m13-step-num">1</span>
            <span className="m13-step-label">Amount</span>
            <div className="m13-step-line" />
          </div>
          <div className="m13-step m13-step-active">
            <span className="m13-step-num">2</span>
            <span className="m13-step-label">Review</span>
            <div className="m13-step-line" />
          </div>
          <div className="m13-step">
            <span className="m13-step-num">3</span>
            <span className="m13-step-label">Receipt</span>
            <div className="m13-step-line" />
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="m13-content">
          {confirmError && (
            <div className="m13-saving-notice" role="alert">
              <div className="m13-saving-notice-head">
                <div className="m13-saving-notice-title">
                  <AlertCircle size={16} aria-hidden="true" />
                  <b>Cannot proceed to saving</b>
                </div>
              </div>
              <p>{confirmError}</p>
            </div>
          )}

          {/* Dark Charcoal Amount Received Card */}
          <section className="m13-amount-card" aria-label="Amount received summary">
            <small className="m13-amount-tag">AMOUNT RECEIVED</small>
            <div className="m13-amount-val">LKR {formattedAmount}</div>
            <div className="m13-amount-sub">
              {draft.customerName} · {draft.method}
            </div>
          </section>

          {/* White Details Breakdown Card */}
          <section className="m13-details-card" aria-label="Payment collection details">
            <div className="m13-detail-row">
              <span className="m13-detail-label">Customer</span>
              <b className="m13-detail-val">{draft.customerId}</b>
            </div>
            <div className="m13-detail-row">
              <span className="m13-detail-label">Loan</span>
              <b className="m13-detail-val">{draft.loanId}</b>
            </div>
            <div className="m13-detail-row">
              <span className="m13-detail-label">Payment date</span>
              <b className="m13-detail-val">{displayDate}</b>
            </div>

            <div className="m13-card-divider" />

            <div className="m13-detail-row">
              <span className="m13-detail-label">Balance before</span>
              <b className="m13-detail-val">LKR {draft.currentBalance.toLocaleString('en-US')}</b>
            </div>
            <div className="m13-detail-row">
              <span className="m13-detail-label">Balance after</span>
              <b className="m13-detail-val">LKR {draft.balanceAfter.toLocaleString('en-US')}</b>
            </div>
          </section>

          {/* Allocation Informational Note */}
          <p className="m13-note-text">
            Applied to the oldest unpaid installment first. Confirm the{' '}
            {draft.method === 'Cash' ? 'cash' : 'bank transfer'} received before recording this payment.
          </p>

          {/* Action Buttons */}
          <div className="m13-actions">
            <button
              type="button"
              className="m13-primary-btn"
              onClick={handleConfirm}
              disabled={isConfirming}
            >
              Confirm &amp; save LKR {formattedShortAmount}
            </button>

            <button
              type="button"
              className="m13-secondary-btn"
              onClick={handleEdit}
              disabled={isConfirming}
            >
              Edit payment
            </button>
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <footer className="m13-bottom-nav" aria-label="Mobile navigation">
          <Link to="/mobile" className="m13-nav-item">
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link to="/admin/customers" className="m13-nav-item">
            <Users size={20} />
            <span>Customers</span>
          </Link>
          <Link to="/mobile/payments/record" className="m13-nav-item m13-nav-active">
            <div className="m13-nav-icon-wrap">
              <Wallet size={19} />
            </div>
            <span>Collections</span>
          </Link>
          <Link to="/admin/loans" className="m13-nav-item">
            <Handshake size={20} />
            <span>Recovery</span>
          </Link>
          <Link to="/admin/dashboard" className="m13-nav-item">
            <User size={20} />
            <span>Profile</span>
          </Link>
          <div className="m13-home-indicator" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
};

export default ReviewPayment;
