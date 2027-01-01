import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router';
import {
  ArrowLeft,
  WifiOff,
  Home,
  Users,
  Wallet,
  Handshake,
  User,
  AlertCircle,
  CheckCircle2,
  Check,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { type PaymentDraft, PAYMENT_DRAFT_KEY } from './RecordPayment';
import {
  type ConfirmedPaymentDraft,
  type DemoSavedPayment,
  DEMO_PAYMENTS_STORAGE_KEY,
  LAST_SAVED_TXN_KEY,
  ensureDraftIdentifiers,
  findSavedDemoPayment,
  formatLkrAmount,
  getSavingStatusSessionKey,
  resetCorruptedDemoPaymentsStore,
  saveDemoPaymentIdempotently,
  validatePaymentDraft,
} from '../data/demoPaymentsStorage';
import './SavingPayment.css';

type SavingPhase = 'invalid' | 'saving' | 'saved' | 'error';

interface SavingErrorInfo {
  code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE' | 'STORAGE_WRITE_FAILED' | 'INVALID_DRAFT';
  message: string;
}

interface InitialSavingState {
  phase: SavingPhase;
  savedPayment: DemoSavedPayment | null;
  errorInfo: SavingErrorInfo | null;
  resumedFromInterrupt: boolean;
  wasAlreadySaved: boolean;
}

const SAVE_ANIMATION_MS = 1400;

function readDraftFromLocationOrSession(locationState: unknown): PaymentDraft | null {
  if (locationState && typeof locationState === 'object' && 'draft' in locationState) {
    const candidate = (locationState as { draft?: PaymentDraft }).draft;
    if (candidate) return candidate;
  }

  try {
    const stored = sessionStorage.getItem(PAYMENT_DRAFT_KEY);
    if (stored) {
      return JSON.parse(stored) as PaymentDraft;
    }
  } catch {
    // Ignore sessionStorage read errors
  }

  return null;
}

const SavingPayment: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Resolve and validate confirmed payment draft from M13
  const { confirmedDraft, validationError } = useMemo<{
    confirmedDraft: ConfirmedPaymentDraft | null;
    validationError: string | null;
  }>(() => {
    const rawDraft = readDraftFromLocationOrSession(location.state);
    const validation = validatePaymentDraft(rawDraft);
    if (!validation.valid) {
      return { confirmedDraft: null, validationError: validation.reason };
    }

    const withIds = ensureDraftIdentifiers(validation.draft);
    // Keep sessionStorage aligned so browser refresh retains the exact same transactionId
    try {
      sessionStorage.setItem(PAYMENT_DRAFT_KEY, JSON.stringify(withIds));
    } catch {
      // Ignore sessionStorage write errors
    }

    return { confirmedDraft: withIds, validationError: null };
  }, [location.state]);

  // Compute initial saving state synchronously to avoid duplicate saves or flicker on refresh
  const initialState = useMemo<InitialSavingState>(() => {
    if (!confirmedDraft) {
      return {
        phase: 'invalid',
        savedPayment: null,
        errorInfo: {
          code: 'INVALID_DRAFT',
          message: validationError || 'No valid payment draft was found.',
        },
        resumedFromInterrupt: false,
        wasAlreadySaved: false,
      };
    }

    const existingLookup = findSavedDemoPayment(
      confirmedDraft.transactionId,
      confirmedDraft.draftId
    );

    if (!existingLookup.ok) {
      return {
        phase: 'error',
        savedPayment: null,
        errorInfo: {
          code: existingLookup.code,
          message: existingLookup.message,
        },
        resumedFromInterrupt: false,
        wasAlreadySaved: false,
      };
    }

    if (existingLookup.payment) {
      return {
        phase: 'saved',
        savedPayment: existingLookup.payment,
        errorInfo: null,
        resumedFromInterrupt: false,
        wasAlreadySaved: true,
      };
    }

    let wasInterrupted = false;
    try {
      const marker = sessionStorage.getItem(
        getSavingStatusSessionKey(confirmedDraft.transactionId)
      );
      wasInterrupted = marker === 'in_progress';
    } catch {
      // Ignore sessionStorage read errors
    }

    return {
      phase: 'saving',
      savedPayment: null,
      errorInfo: null,
      resumedFromInterrupt: wasInterrupted,
      wasAlreadySaved: false,
    };
  }, [confirmedDraft, validationError]);

  const [phase, setPhase] = useState<SavingPhase>(initialState.phase);
  const [savedPayment, setSavedPayment] = useState<DemoSavedPayment | null>(
    initialState.savedPayment
  );
  const [errorInfo, setErrorInfo] = useState<SavingErrorInfo | null>(
    initialState.errorInfo
  );
  const [resumedFromInterrupt] = useState<boolean>(initialState.resumedFromInterrupt);
  const [wasAlreadySaved, setWasAlreadySaved] = useState<boolean>(
    initialState.wasAlreadySaved
  );
  const [saveAttempt, setSaveAttempt] = useState<number>(0);

  const savingInFlightRef = useRef<boolean>(false);

  const navigateToPaymentSuccess = useCallback(
    (payment: DemoSavedPayment) => {
      try {
        sessionStorage.setItem(LAST_SAVED_TXN_KEY, payment.transactionId);
        sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
        sessionStorage.removeItem(getSavingStatusSessionKey(payment.transactionId));
      } catch {
        // Ignore storage cleanup errors
      }

      navigate(
        `/mobile/payments/success?txn=${encodeURIComponent(payment.transactionId)}`,
        {
          replace: true,
          state: { transactionId: payment.transactionId },
        }
      );
    },
    [navigate]
  );

  // If already saved (e.g. direct revisit or refresh), redirect cleanly to M15 without re-saving
  useEffect(() => {
    if (phase !== 'saved' || !savedPayment) {
      return;
    }

    navigateToPaymentSuccess(savedPayment);
  }, [phase, savedPayment, navigateToPaymentSuccess]);

  // Execute idempotent local save when in saving phase
  useEffect(() => {
    if (phase !== 'saving' || !confirmedDraft) {
      return;
    }

    if (savingInFlightRef.current) {
      return;
    }

    savingInFlightRef.current = true;
    const statusKey = getSavingStatusSessionKey(confirmedDraft.transactionId);

    try {
      sessionStorage.setItem(statusKey, 'in_progress');
    } catch {
      // Non-fatal if sessionStorage is unavailable
    }

    const timerId = window.setTimeout(() => {
      const result = saveDemoPaymentIdempotently(confirmedDraft);

      try {
        sessionStorage.removeItem(statusKey);
      } catch {
        // Ignore cleanup failure
      }

      savingInFlightRef.current = false;

      if (result.status === 'saved') {
        setSavedPayment(result.payment);
        setWasAlreadySaved(false);
        setErrorInfo(null);
        setPhase('saved');
        navigateToPaymentSuccess(result.payment);
      } else if (result.status === 'already_saved') {
        setSavedPayment(result.payment);
        setWasAlreadySaved(true);
        setErrorInfo(null);
        setPhase('saved');
        navigateToPaymentSuccess(result.payment);
      } else if (result.status === 'storage_error') {
        setErrorInfo({
          code: result.code,
          message: result.message,
        });
        setPhase('error');
      } else {
        setErrorInfo({
          code: 'INVALID_DRAFT',
          message: result.message,
        });
        setPhase('invalid');
      }
    }, SAVE_ANIMATION_MS);

    return () => {
      window.clearTimeout(timerId);
      savingInFlightRef.current = false;
      try {
        sessionStorage.removeItem(statusKey);
      } catch {
        // Ignore cleanup failure
      }
    };
  }, [phase, confirmedDraft, saveAttempt, navigateToPaymentSuccess]);

  const isSaving = phase === 'saving';

  const clearActiveSessionDraft = () => {
    try {
      sessionStorage.removeItem(PAYMENT_DRAFT_KEY);
      if (confirmedDraft) {
        sessionStorage.removeItem(
          getSavingStatusSessionKey(confirmedDraft.transactionId)
        );
      }
    } catch {
      // Ignore storage cleanup errors
    }
  };

  const handleBackToReview = () => {
    if (isSaving || !confirmedDraft) return;
    navigate('/mobile/payments/review', { state: { draft: confirmedDraft } });
  };

  const handleRetrySave = () => {
    if (isSaving || !confirmedDraft) return;
    setErrorInfo(null);
    setPhase('saving');
    setSaveAttempt((prev) => prev + 1);
  };

  const handleResetAndRetry = () => {
    if (isSaving || !confirmedDraft) return;
    const resetOk = resetCorruptedDemoPaymentsStore();
    if (!resetOk) {
      setErrorInfo({
        code: 'STORAGE_UNAVAILABLE',
        message: 'Could not reset browser local storage. Please check browser storage settings.',
      });
      return;
    }
    setErrorInfo(null);
    setPhase('saving');
    setSaveAttempt((prev) => prev + 1);
  };

  const handleRecordAnother = () => {
    if (isSaving) return;
    clearActiveSessionDraft();
    navigate('/mobile/payments/record');
  };

  const handleGoToPayments = () => {
    if (isSaving) return;
    clearActiveSessionDraft();
    navigate('/admin/payments');
  };

  // Guard screen if draft is missing or invalid
  if (phase === 'invalid' || !confirmedDraft) {
    return (
      <div className="m14-mobile-viewport">
        <div className="m14-mobile-frame">
          <header className="m14-header">
            <button
              type="button"
              className="m14-back-btn"
              onClick={() => navigate('/mobile/payments/record')}
              aria-label="Go to record payment"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="m14-header-title-box">
              <h1>Saving payment</h1>
              <span className="m14-header-subtitle">Unable to locate confirmed draft</span>
            </div>
          </header>

          <main className="m14-content m14-empty-state">
            <div className="m14-empty-card">
              <AlertCircle size={36} className="m14-empty-icon" aria-hidden="true" />
              <h2>No confirmed payment draft</h2>
              <p>
                {errorInfo?.message ||
                  'No confirmed payment draft was found to save. Please record and review a payment first.'}
              </p>
              <button
                type="button"
                className="m14-primary-btn m14-full-btn"
                onClick={() => navigate('/mobile/payments/record')}
              >
                Go to Record payment →
              </button>
            </div>
          </main>

          <footer className="m14-bottom-nav" aria-label="Mobile navigation">
            <Link to="/mobile" className="m14-nav-item">
              <Home size={20} />
              <span>Home</span>
            </Link>
            <Link to="/admin/customers" className="m14-nav-item">
              <Users size={20} />
              <span>Customers</span>
            </Link>
            <Link to="/mobile/payments/record" className="m14-nav-item m14-nav-active">
              <div className="m14-nav-icon-wrap">
                <Wallet size={19} />
              </div>
              <span>Collections</span>
            </Link>
            <Link to="/admin/loans" className="m14-nav-item">
              <Handshake size={20} />
              <span>Recovery</span>
            </Link>
            <Link to="/admin/dashboard" className="m14-nav-item">
              <User size={20} />
              <span>Profile</span>
            </Link>
            <div className="m14-home-indicator" aria-hidden="true" />
          </footer>
        </div>
      </div>
    );
  }

  const displayAmount = savedPayment
    ? savedPayment.formattedAmount
    : formatLkrAmount(confirmedDraft.amount);
  const displayCustomerName = savedPayment?.customerName || confirmedDraft.customerName;
  const displayCustomerId = savedPayment?.customerId || confirmedDraft.customerId;
  const displayLoanId = savedPayment?.loanId || confirmedDraft.loanId;
  const displayMethod = savedPayment?.method || confirmedDraft.method;
  const displayTransactionId = savedPayment?.transactionId || confirmedDraft.transactionId;
  const displayOriginalBalance = savedPayment?.originalBalance ?? confirmedDraft.currentBalance;
  const displayRemainingBalance = savedPayment?.remainingBalance ?? confirmedDraft.balanceAfter;
  const rawDate = savedPayment?.paymentDate || confirmedDraft.date;
  const displayDate = rawDate.includes('October') ? rawDate.replace('October', 'Oct') : rawDate;

  const headerSubtitle =
    phase === 'saving'
      ? 'Saving collection locally on this device'
      : phase === 'saved'
        ? 'Opening payment confirmation...'
        : 'Local demo save could not complete';

  const offlineBannerText =
    phase === 'saving'
      ? 'Offline · Saving locally on this device (demo)'
      : phase === 'saved'
        ? 'Local demo saved · Not synced to server'
        : 'Offline · Local storage error encountered';

  return (
    <div className="m14-mobile-viewport">
      <div className="m14-mobile-frame" aria-busy={isSaving}>
        {/* Top Header */}
        <header className="m14-header">
          <button
            type="button"
            className="m14-back-btn"
            onClick={handleBackToReview}
            disabled={isSaving}
            aria-label={isSaving ? 'Back disabled while saving' : 'Back to review payment'}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="m14-header-title-box">
            <h1>Saving payment</h1>
            <span className="m14-header-subtitle">{headerSubtitle}</span>
          </div>
        </header>

        {/* Offline / Local Demo Status Banner */}
        <div className="m14-offline-banner" role="status">
          <WifiOff size={15} className="m14-offline-icon" aria-hidden="true" />
          <span>{offlineBannerText}</span>
        </div>

        {/* 3-Step Progress Stepper */}
        <nav className="m14-stepper" aria-label="Payment steps">
          <div className="m14-step m14-step-completed">
            <span className="m14-step-check" aria-hidden="true">
              <Check size={12} strokeWidth={3} />
            </span>
            <span className="m14-step-label">Amount</span>
          </div>
          <div className="m14-step m14-step-completed">
            <span className="m14-step-check" aria-hidden="true">
              <Check size={12} strokeWidth={3} />
            </span>
            <span className="m14-step-label">Review</span>
          </div>
          <div className="m14-step m14-step-active" aria-current="step">
            <span className="m14-step-num">3</span>
            <span className="m14-step-label">Saving</span>
            <div className="m14-step-line" />
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="m14-content">
          {/* SAVING STATE: Loading Animation + Saving Message */}
          {phase === 'saving' && (
            <section
              className="m14-status-card m14-status-card-saving"
              role="status"
              aria-live="polite"
            >
              <div className="m14-loader-shell" aria-hidden="true">
                <div className="m14-loader-pulse" />
                <div className="m14-loader-ring" />
                <div className="m14-loader-core">
                  <Loader2 size={24} className="m14-loader-spin" />
                </div>
              </div>

              <span className="m14-phase-pill m14-phase-pill-saving">
                SAVING ON THIS DEVICE
              </span>

              <h2 className="m14-status-title">
                {resumedFromInterrupt
                  ? 'Resuming local payment save...'
                  : 'Saving payment...'}
              </h2>

              <p className="m14-status-message">
                {resumedFromInterrupt
                  ? `A page refresh interrupted the previous attempt. Safely completing local demo saving for LKR ${displayAmount} without duplicating records.`
                  : `Saving LKR ${displayAmount} (${displayMethod}) for ${displayCustomerName}. Controls are temporarily locked to prevent duplicate submissions.`}
              </p>

              <div className="m14-progress-track" aria-hidden="true">
                <div className="m14-progress-bar" />
              </div>
            </section>
          )}

          {/* SAVED STATE: Brief transition fallback while navigating to M15 */}
          {phase === 'saved' && (
            <section
              className="m14-status-card m14-status-card-saved"
              role="status"
              aria-live="polite"
            >
              <div className="m14-success-icon-wrap" aria-hidden="true">
                <CheckCircle2 size={34} />
              </div>

              <span className="m14-phase-pill m14-phase-pill-demo">
                SAVED ON THIS DEVICE
              </span>

              <h2 className="m14-status-title">Payment saved locally (Demo)</h2>

              <p className="m14-status-message">
                {wasAlreadySaved
                  ? `Existing local demo record verified for ${displayCustomerName}. Opening confirmation...`
                  : `Saved to browser localStorage for ${displayCustomerName}. Opening Payment Success...`}
              </p>
            </section>
          )}

          {/* ERROR STATE: Safe Storage Error Handling */}
          {phase === 'error' && errorInfo && (
            <section className="m14-status-card m14-status-card-error" role="alert">
              <div className="m14-error-icon-wrap" aria-hidden="true">
                <ShieldAlert size={32} />
              </div>

              <span className="m14-phase-pill m14-phase-pill-error">
                LOCAL STORAGE ERROR
              </span>

              <h2 className="m14-status-title">Could not save locally</h2>

              <p className="m14-status-message">
                {errorInfo.message} Your confirmed payment draft is still preserved so no data was lost.
              </p>
            </section>
          )}

          {/* Dark Charcoal Amount & Customer Card (Matches M13 Figma card) */}
          <section className="m14-amount-card" aria-label="Payment amount and customer">
            <div className="m14-amount-top">
              <small className="m14-amount-tag">
                {phase === 'saved' ? 'LOCAL DEMO AMOUNT' : 'SAVING AMOUNT'}
              </small>
              <span className="m14-loan-pill">{displayLoanId}</span>
            </div>
            <div className="m14-amount-val">LKR {displayAmount}</div>
            <div className="m14-amount-sub">
              {displayCustomerName} · {displayMethod}
            </div>
          </section>

          {/* Details Breakdown Card */}
          <section className="m14-details-card" aria-label="Payment details">
            <div className="m14-detail-row">
              <span className="m14-detail-label">Transaction ID</span>
              <b className="m14-detail-val m14-mono">{displayTransactionId}</b>
            </div>
            <div className="m14-detail-row">
              <span className="m14-detail-label">Customer</span>
              <b className="m14-detail-val">
                {displayCustomerName} ({displayCustomerId})
              </b>
            </div>
            <div className="m14-detail-row">
              <span className="m14-detail-label">Loan ID</span>
              <b className="m14-detail-val">{displayLoanId}</b>
            </div>
            <div className="m14-detail-row">
              <span className="m14-detail-label">Method</span>
              <b className="m14-detail-val">{displayMethod}</b>
            </div>
            <div className="m14-detail-row">
              <span className="m14-detail-label">Payment date</span>
              <b className="m14-detail-val">{displayDate}</b>
            </div>

            <div className="m14-card-divider" />

            <div className="m14-detail-row">
              <span className="m14-detail-label">Original balance</span>
              <b className="m14-detail-val">LKR {formatLkrAmount(displayOriginalBalance)}</b>
            </div>
            <div className="m14-detail-row">
              <span className="m14-detail-label">Remaining balance</span>
              <b className="m14-detail-val m14-balance-after">
                LKR {formatLkrAmount(displayRemainingBalance)}
              </b>
            </div>
            <div className="m14-detail-row">
              <span className="m14-detail-label">Sync status</span>
              <span className="m14-sync-badge">
                {phase === 'saved' ? 'Local demo only · Not synced' : 'Local browser save'}
              </span>
            </div>
          </section>

          {/* Clear Local Demo Explanation Box */}
          <aside className="m14-demo-notice" aria-label="Local demo storage explanation">
            <div className="m14-demo-notice-head">
              <HardDrive size={16} aria-hidden="true" />
              <strong>Frontend local demo saving only</strong>
            </div>
            <p>
              This app has no backend server or payment gateway. Demo payments are stored separately in
              your browser under <code>{DEMO_PAYMENTS_STORAGE_KEY}</code> without modifying historical
              payment records or teammate loan data.
            </p>
          </aside>

          {/* Action Buttons (Locked/Disabled while saving) */}
          <div className="m14-actions">
            {phase === 'saving' && (
              <>
                <button
                  type="button"
                  className="m14-primary-btn"
                  disabled
                  aria-disabled="true"
                >
                  <Loader2 size={17} className="m14-btn-spin" aria-hidden="true" />
                  <span>Saving payment...</span>
                </button>
                <button
                  type="button"
                  className="m14-secondary-btn"
                  disabled
                  aria-disabled="true"
                >
                  Back to review
                </button>
              </>
            )}

            {phase === 'saved' && (
              <>
                <button
                  type="button"
                  className="m14-primary-btn"
                  onClick={handleRecordAnother}
                >
                  Record another payment
                </button>
                <button
                  type="button"
                  className="m14-secondary-btn"
                  onClick={handleGoToPayments}
                >
                  Back to payments register
                </button>
              </>
            )}

            {phase === 'error' && (
              <>
                <button
                  type="button"
                  className="m14-primary-btn"
                  onClick={handleRetrySave}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Retry local save</span>
                </button>
                {errorInfo?.code === 'CORRUPTED_STORAGE' && (
                  <button
                    type="button"
                    className="m14-warning-btn"
                    onClick={handleResetAndRetry}
                  >
                    Reset demo storage &amp; retry
                  </button>
                )}
                <button
                  type="button"
                  className="m14-secondary-btn"
                  onClick={handleBackToReview}
                >
                  Back to review payment
                </button>
              </>
            )}
          </div>
        </main>

        {/* Mobile Bottom Navigation (Disabled while saving) */}
        <footer
          className={`m14-bottom-nav ${isSaving ? 'm14-bottom-nav-disabled' : ''}`}
          aria-label="Mobile navigation"
        >
          <Link
            to="/mobile"
            className={`m14-nav-item ${isSaving ? 'm14-nav-disabled' : ''}`}
            aria-disabled={isSaving}
            tabIndex={isSaving ? -1 : undefined}
            onClick={(e) => {
              if (isSaving) e.preventDefault();
            }}
          >
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link
            to="/admin/customers"
            className={`m14-nav-item ${isSaving ? 'm14-nav-disabled' : ''}`}
            aria-disabled={isSaving}
            tabIndex={isSaving ? -1 : undefined}
            onClick={(e) => {
              if (isSaving) e.preventDefault();
            }}
          >
            <Users size={20} />
            <span>Customers</span>
          </Link>
          <Link
            to="/mobile/payments/record"
            className={`m14-nav-item m14-nav-active ${isSaving ? 'm14-nav-disabled' : ''}`}
            aria-disabled={isSaving}
            tabIndex={isSaving ? -1 : undefined}
            onClick={(e) => {
              if (isSaving) e.preventDefault();
            }}
          >
            <div className="m14-nav-icon-wrap">
              <Wallet size={19} />
            </div>
            <span>Collections</span>
          </Link>
          <Link
            to="/admin/loans"
            className={`m14-nav-item ${isSaving ? 'm14-nav-disabled' : ''}`}
            aria-disabled={isSaving}
            tabIndex={isSaving ? -1 : undefined}
            onClick={(e) => {
              if (isSaving) e.preventDefault();
            }}
          >
            <Handshake size={20} />
            <span>Recovery</span>
          </Link>
          <Link
            to="/admin/dashboard"
            className={`m14-nav-item ${isSaving ? 'm14-nav-disabled' : ''}`}
            aria-disabled={isSaving}
            tabIndex={isSaving ? -1 : undefined}
            onClick={(e) => {
              if (isSaving) e.preventDefault();
            }}
          >
            <User size={20} />
            <span>Profile</span>
          </Link>
          <div className="m14-home-indicator" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
};

export default SavingPayment;
