import React, { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  ContactChannel,
  ContactOutcome,
  LogContactPayload,
  OverdueAccount,
} from '../../data/overdueData';
import { formatLkr } from '../../data/reportsData';
import './LogContactModal.css';

interface LogContactModalProps {
  account: OverdueAccount;
  onClose: () => void;
  onSubmit: (payload: LogContactPayload) => Promise<void>;
}

const CHANNELS: ContactChannel[] = ['Phone Call', 'Field Visit', 'SMS', 'Email'];

const OUTCOMES: ContactOutcome[] = [
  'Promise to Pay',
  'Partial Payment Arranged',
  'No Answer',
  'Unable to Pay',
  'Escalated to Owner',
];

const LogContactModal: React.FC<LogContactModalProps> = ({
  account,
  onClose,
  onSubmit,
}) => {
  const [channel, setChannel] = useState<ContactChannel>('Phone Call');
  const [outcome, setOutcome] = useState<ContactOutcome>('Promise to Pay');
  const [promisedAmount, setPromisedAmount] = useState<string>(
    String(account.dailyInstallment),
  );
  const [nextFollowUpDate, setNextFollowUpDate] = useState<string>(
    account.nextFollowUpDate || '2026-10-22',
  );
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const showPromisedAmount =
    outcome === 'Promise to Pay' || outcome === 'Partial Payment Arranged';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setValidationError('Please enter contact summary notes before saving.');
      return;
    }

    const parsedAmount = showPromisedAmount ? Number(promisedAmount) : undefined;
    if (showPromisedAmount && (!parsedAmount || parsedAmount <= 0)) {
      setValidationError('Please enter a valid promised payment amount in LKR.');
      return;
    }

    setValidationError(null);
    setSaving(true);
    try {
      await onSubmit({
        loanId: account.loanId,
        channel,
        outcome,
        promisedAmount: parsedAmount,
        nextFollowUpDate: nextFollowUpDate || undefined,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : 'Could not save contact log. Please try again.',
      );
      setSaving(false);
    }
  };

  return (
    <div
      className="ovd-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-contact-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="card ovd-modal">
        <div className="ovd-modal-head">
          <div>
            <h2 id="log-contact-title">Log recovery contact</h2>
            <p className="muted">
              {account.loanId} · {account.customerName} ({account.customerId}) · Shortfall{' '}
              {formatLkr(account.shortfallAmount)}
            </p>
          </div>
          <button
            type="button"
            className="ovd-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="ovd-modal-form" onSubmit={(e) => void handleSubmit(e)}>
          <div className="ovd-modal-row">
            <label className="ovd-field">
              <span>Contact channel *</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as ContactChannel)}
                disabled={saving}
              >
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="ovd-field">
              <span>Outcome *</span>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as ContactOutcome)}
                disabled={saving}
              >
                {OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="ovd-modal-row">
            {showPromisedAmount && (
              <label className="ovd-field">
                <span>Promised amount (LKR) *</span>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={promisedAmount}
                  onChange={(e) => setPromisedAmount(e.target.value)}
                  disabled={saving}
                />
              </label>
            )}

            <label className="ovd-field">
              <span>Next follow-up date</span>
              <input
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
                disabled={saving}
              />
            </label>
          </div>

          <label className="ovd-field">
            <span>Contact notes *</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record borrower response, visit details, or payment commitment…"
              disabled={saving}
            />
          </label>

          {validationError && (
            <p className="ovd-modal-error" role="alert">
              {validationError}
            </p>
          )}

          <div className="ovd-modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={saving}
            >
              {saving ? 'Saving contact…' : 'Save contact log'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LogContactModal;
