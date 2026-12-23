import React, { useState, useRef, useMemo } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router';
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
import { INITIAL_CUSTOMERS } from '../data/customersData';
import {
  createDraftIdentifiers,
  isDemoTransactionSaved,
  roundCurrency,
} from '../data/demoPaymentsStorage';
import './RecordPayment.css';

export interface PaymentDraft {
  draftId?: string;
  transactionId?: string;
  receiptId?: string;
  customerId: string;
  customerName: string;
  loanId: string;
  currentBalance: number;
  amount: number;
  rawAmount: string;
  method: 'Cash' | 'Bank transfer';
  date: string;
  balanceAfter: number;
}

export const PAYMENT_DRAFT_KEY = 'hsl_m12_payment_draft';

const DEFAULT_CUSTOMER = {
  id: 'CUS-001',
  name: 'Nimal Perera',
  loanId: 'LN-1048',
  balance: 48000,
};

const RecordPayment: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  // Determine Customer / Loan from query params, existing data, or default Figma specimen
  const customer = useMemo(() => {
    const requestedCustomer = searchParams.get('customer') || searchParams.get('customerId');
    const requestedLoan = searchParams.get('loan') || searchParams.get('loanId');

    if (requestedCustomer || requestedLoan) {
      const match = INITIAL_CUSTOMERS.find(
        (c) =>
          (requestedCustomer && (c.id === requestedCustomer || c.name.toLowerCase() === requestedCustomer.toLowerCase())) ||
          (requestedLoan && (c.latestLoan === requestedLoan || c.loans.some((l) => l.id === requestedLoan)))
      );
      if (match) {
        // Extract numeric balance
        const numBal = parseInt(match.currentBalance.replace(/[^0-9]/g, ''), 10) || 48000;
        return {
          id: match.id,
          name: match.name,
          loanId: match.latestLoan || 'LN-02481',
          balance: numBal,
        };
      }
    }
    return DEFAULT_CUSTOMER;
  }, [searchParams]);

  // Load existing draft if returning from review or re-visiting
  const savedDraft = useMemo(() => {
    // 1. Check router state (e.g. from M13 "Edit payment")
    if (location.state && (location.state as { draft?: PaymentDraft }).draft) {
      const stateDraft = (location.state as { draft: PaymentDraft }).draft;
      if (isDemoTransactionSaved(stateDraft.transactionId, stateDraft.draftId)) {
        return null;
      }
      return stateDraft;
    }
    // 2. Check sessionStorage (ignore if already saved in M14 so new entries start fresh)
    try {
      const stored = sessionStorage.getItem(PAYMENT_DRAFT_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as PaymentDraft;
        if (isDemoTransactionSaved(parsed.transactionId, parsed.draftId)) {
          return null;
        }
        return parsed;
      }
    } catch {
      // Ignore storage parse errors
    }
    return null;
  }, [location.state]);

  const [amountInput, setAmountInput] = useState<string>(() => {
    if (savedDraft?.rawAmount) return savedDraft.rawAmount;
    if (savedDraft?.amount) return savedDraft.amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
    return '1,000.00';
  });

  const [method, setMethod] = useState<'Cash' | 'Bank transfer'>(() => {
    return savedDraft?.method || 'Cash';
  });

  const [isCustomMode, setIsCustomMode] = useState<boolean>(() => {
    if (!savedDraft) return false;
    return savedDraft.amount !== 1000 && savedDraft.amount !== 2000;
  });

  // Calculate numeric amount & validation
  const { numericAmount, error } = useMemo(() => {
    const raw = amountInput.trim().replace(/,/g, '');
    if (!raw) {
      return { numericAmount: 0, error: 'Please enter a payment amount.' };
    }
    const val = Number(raw);
    if (isNaN(val)) {
      return { numericAmount: 0, error: 'Please enter a valid numeric amount.' };
    }
    if (val <= 0) {
      return { numericAmount: val, error: 'Payment amount must be greater than LKR 0.00.' };
    }
    if (val > customer.balance) {
      return {
        numericAmount: val,
        error: `Amount exceeds current balance of LKR ${customer.balance.toLocaleString('en-US')}.00.`,
      };
    }
    return { numericAmount: val, error: null };
  }, [amountInput, customer.balance]);

  // Balance calculations
  const balanceAfter = useMemo(() => {
    if (error || numericAmount <= 0) {
      return customer.balance;
    }
    return Math.max(0, customer.balance - numericAmount);
  }, [customer.balance, numericAmount, error]);

  // Handle preset buttons
  const handleSelectPreset = (value: number) => {
    setIsCustomMode(false);
    const formatted = value.toLocaleString('en-US', { minimumFractionDigits: 2 });
    setAmountInput(formatted);
  };

  const handleSelectOther = () => {
    setIsCustomMode(true);
    if (amountInput === '1,000.00' || amountInput === '2,000.00') {
      setAmountInput('');
    }
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Allow digits, single decimal point, and commas
    if (/^[0-9,.]*$/.test(val)) {
      setAmountInput(val);
      const parsed = parseFloat(val.replace(/,/g, ''));
      if (parsed !== 1000 && parsed !== 2000) {
        setIsCustomMode(true);
      }
    }
  };

  const handleInputBlur = () => {
    const clean = amountInput.trim().replace(/,/g, '');
    const num = parseFloat(clean);
    if (!isNaN(num) && num > 0) {
      setAmountInput(num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    }
  };

  // Navigate to M13 (Review payment) and preserve draft with stable IDs
  const handleReview = () => {
    if (error || numericAmount <= 0) {
      inputRef.current?.focus();
      return;
    }

    const roundedAmount = roundCurrency(numericAmount);
    const roundedBalanceAfter = Math.max(0, roundCurrency(customer.balance - roundedAmount));

    const canReuseSavedIds =
      savedDraft &&
      typeof savedDraft.draftId === 'string' &&
      savedDraft.draftId.length > 0 &&
      typeof savedDraft.transactionId === 'string' &&
      savedDraft.transactionId.length > 0 &&
      savedDraft.customerId === customer.id &&
      savedDraft.loanId === customer.loanId &&
      roundCurrency(savedDraft.currentBalance) === roundCurrency(customer.balance) &&
      roundCurrency(savedDraft.amount) === roundedAmount &&
      savedDraft.method === method &&
      !isDemoTransactionSaved(savedDraft.transactionId, savedDraft.draftId);

    const identifiers = canReuseSavedIds
      ? {
          draftId: savedDraft.draftId!,
          transactionId: savedDraft.transactionId!,
          receiptId:
            savedDraft.receiptId ||
            `RCP-DEMO-${savedDraft.transactionId!.replace(/^TXN-DEMO-/i, '')}`,
        }
      : createDraftIdentifiers();

    const draft: PaymentDraft = {
      draftId: identifiers.draftId,
      transactionId: identifiers.transactionId,
      receiptId: identifiers.receiptId,
      customerId: customer.id,
      customerName: customer.name,
      loanId: customer.loanId,
      currentBalance: roundCurrency(customer.balance),
      amount: roundedAmount,
      rawAmount: amountInput,
      method,
      date: '21 October 2026',
      balanceAfter: roundedBalanceAfter,
    };

    try {
      sessionStorage.setItem(PAYMENT_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Storage unavailable fallback
    }

    navigate('/mobile/payments/review', { state: { draft } });
  };

  // Determine active preset
  const is1kActive = !isCustomMode && (amountInput === '1,000.00' || amountInput === '1000' || numericAmount === 1000);
  const is2kActive = !isCustomMode && (amountInput === '2,000.00' || amountInput === '2000' || numericAmount === 2000);
  const isOtherActive = isCustomMode || (!is1kActive && !is2kActive);

  return (
    <div className="m12-mobile-viewport">
      <div className="m12-mobile-frame">
        {/* Top Header */}
        <header className="m12-header">
          <button
            type="button"
            className="m12-back-btn"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="m12-header-title-box">
            <h1>Record payment</h1>
            <span className="m12-header-date">21 October 2026</span>
          </div>
        </header>

        {/* Offline Status Banner */}
        <div className="m12-offline-banner" role="status">
          <WifiOff size={15} className="m12-offline-icon" aria-hidden="true" />
          <span>Offline · ready to save on this device</span>
        </div>

        {/* 3-Step Progress Stepper */}
        <nav className="m12-stepper" aria-label="Payment steps">
          <div className="m12-step m12-step-active">
            <span className="m12-step-num">1</span>
            <span className="m12-step-label">Amount</span>
            <div className="m12-step-line" />
          </div>
          <div className="m12-step">
            <span className="m12-step-num">2</span>
            <span className="m12-step-label">Review</span>
            <div className="m12-step-line" />
          </div>
          <div className="m12-step">
            <span className="m12-step-num">3</span>
            <span className="m12-step-label">Receipt</span>
            <div className="m12-step-line" />
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="m12-content">
          {/* Customer & Loan Information Card */}
          <section className="m12-customer-card" aria-label="Customer and loan information">
            <div className="m12-customer-details">
              <strong className="m12-customer-name">{customer.name}</strong>
              <span className="m12-customer-id">{customer.id}</span>
            </div>
            <div className="m12-loan-badge" aria-label={`Loan reference ${customer.loanId}`}>
              {customer.loanId}
            </div>
          </section>

          {/* Payment Amount Input */}
          <section className="m12-section">
            <label htmlFor="payment-amount" className="m12-section-label">
              Payment amount (LKR)
            </label>
            <div
              className={`m12-amount-box ${error ? 'm12-amount-box-error' : ''}`}
              onClick={() => inputRef.current?.focus()}
            >
              <input
                id="payment-amount"
                ref={inputRef}
                type="text"
                inputMode="decimal"
                className="m12-amount-input"
                value={amountInput}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                placeholder="0.00"
                aria-invalid={!!error}
                aria-describedby={error ? 'm12-amount-error' : undefined}
              />
            </div>

            {error && (
              <div id="m12-amount-error" className="m12-error-message" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Quick Amount Buttons */}
            <div className="m12-quick-row">
              <button
                type="button"
                className={`m12-quick-btn ${is1kActive ? 'm12-quick-btn-active' : ''}`}
                onClick={() => handleSelectPreset(1000)}
              >
                LKR 1,000
              </button>
              <button
                type="button"
                className={`m12-quick-btn ${is2kActive ? 'm12-quick-btn-active' : ''}`}
                onClick={() => handleSelectPreset(2000)}
              >
                LKR 2,000
              </button>
              <button
                type="button"
                className={`m12-quick-btn ${isOtherActive ? 'm12-quick-btn-active' : ''}`}
                onClick={handleSelectOther}
              >
                Other
              </button>
            </div>
          </section>

          {/* Payment Method Selector */}
          <section className="m12-section">
            <label className="m12-section-label">Payment method</label>
            <div className="m12-method-row">
              <button
                type="button"
                className={`m12-method-btn ${method === 'Cash' ? 'm12-method-btn-active' : ''}`}
                onClick={() => setMethod('Cash')}
              >
                Cash
              </button>
              <button
                type="button"
                className={`m12-method-btn ${method === 'Bank transfer' ? 'm12-method-btn-active' : ''}`}
                onClick={() => setMethod('Bank transfer')}
              >
                Bank transfer
              </button>
            </div>
          </section>

          {/* Balance Preview Card */}
          <section className="m12-balance-card" aria-label="Loan balance summary">
            <div className="m12-balance-row">
              <span className="m12-balance-label">Current balance</span>
              <b className="m12-balance-val">
                LKR {customer.balance.toLocaleString('en-US')}
              </b>
            </div>
            <div className="m12-balance-row">
              <span className="m12-balance-label">Balance after payment</span>
              <b className="m12-balance-val">
                LKR {balanceAfter.toLocaleString('en-US')}
              </b>
            </div>
            <p className="m12-balance-note">
              Oldest unpaid installment is settled first.
            </p>
          </section>

          {/* Information Notice */}
          <div className="m12-info-block">
            <p className="m12-info-text">
              Check the customer, loan and amount before saving. Your receipt will be available after saving.
            </p>
            <p className="m12-info-advance">
              Partial and advance payments are supported.
            </p>
          </div>

          {/* Primary Action Button */}
          <button
            type="button"
            className="m12-primary-btn"
            onClick={handleReview}
            disabled={!!error || numericAmount <= 0}
          >
            <span>Review payment</span>
            <span aria-hidden="true">→</span>
          </button>
        </main>

        {/* Mobile Bottom Navigation */}
        <footer className="m12-bottom-nav" aria-label="Mobile navigation">
          <Link to="/mobile" className="m12-nav-item">
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link to="/admin/customers" className="m12-nav-item">
            <Users size={20} />
            <span>Customers</span>
          </Link>
          <Link to="/mobile/payments/record" className="m12-nav-item m12-nav-active">
            <div className="m12-nav-icon-wrap">
              <Wallet size={19} />
            </div>
            <span>Collections</span>
          </Link>
          <Link to="/admin/loans" className="m12-nav-item">
            <Handshake size={20} />
            <span>Recovery</span>
          </Link>
          <Link to="/admin/dashboard" className="m12-nav-item">
            <User size={20} />
            <span>Profile</span>
          </Link>
          <div className="m12-home-indicator" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
};

export default RecordPayment;
