import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import LogContactModal from '../components/Overdue/LogContactModal';
import {
  formatShortDate,
  type ContactChannel,
  type ContactOutcome,
  type LogContactPayload,
  type OverdueOverviewData,
  type RecoveryStatus,
} from '../data/overdueData';
import { formatLkr } from '../data/reportsData';
import {
  escalateToRecovery,
  fetchOverdueOverview,
  logRecoveryContact,
  updateRecoveryCaseStatus,
} from '../services/overdueService';
import './DebtRecovery.css';

const RECOVERY_STATUSES: RecoveryStatus[] = [
  'Active Recovery',
  'Promise to Pay',
  'Escalated to Owner',
  'Resolved',
];

type QueueScope = 'recovery' | 'all';

function recoveryStatusClass(status: RecoveryStatus): string {
  switch (status) {
    case 'Resolved':
      return 'status status-current';
    case 'Promise to Pay':
      return 'status rec-badge-amber';
    case 'Escalated to Owner':
    case 'Active Recovery':
      return 'status status-overdue';
  }
}

function outcomeBadgeClass(outcome: ContactOutcome): string {
  if (outcome === 'Promise to Pay' || outcome === 'Partial Payment Arranged') {
    return 'status status-current';
  }
  if (outcome === 'Escalated to Owner' || outcome === 'Unable to Pay') {
    return 'status status-overdue';
  }
  return 'status rec-badge-amber';
}

function ChannelIcon({ channel }: { channel: ContactChannel }) {
  if (channel === 'Field Visit') return <MapPin size={14} />;
  if (channel === 'SMS') return <MessageSquare size={14} />;
  if (channel === 'Email') return <Mail size={14} />;
  return <PhoneCall size={14} />;
}

const DebtRecovery: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedLoanId = searchParams.get('loan');

  const [data, setData] = useState<OverdueOverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [scope, setScope] = useState<QueueScope>(requestedLoanId ? 'all' : 'recovery');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All statuses' | RecoveryStatus>('All statuses');
  const [selectedLoanId, setSelectedLoanId] = useState<string>(requestedLoanId || '');

  const [draftEdits, setDraftEdits] = useState<{
    loanId: string;
    status: RecoveryStatus;
    nextFollowUpDate: string;
  } | null>(null);
  const [savingStatus, setSavingStatus] = useState<boolean>(false);
  const [escalating, setEscalating] = useState<boolean>(false);
  const [showContactModal, setShowContactModal] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchOverdueOverview(controller.signal);
        if (!cancelled) {
          setData(result.data);
        }
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load debt recovery queue right now.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    const refresh = () => setReloadTick((n) => n + 1);
    window.addEventListener('overdue-store-updated', refresh);
    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener('overdue-store-updated', refresh);
    };
  }, [reloadTick]);

  const queueCases = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();

    return data.accounts.filter((acc) => {
      const matchesScope = scope === 'all' || acc.inRecoveryQueue;
      const matchesStatus =
        statusFilter === 'All statuses' || acc.recoveryStatus === statusFilter;
      const matchesSearch =
        !query ||
        `${acc.loanId} ${acc.customerId} ${acc.customerName} ${acc.assignedOfficer} ${acc.mobile}`
          .toLowerCase()
          .includes(query);
      return matchesScope && matchesStatus && matchesSearch;
    });
  }, [data, scope, statusFilter, search]);

  const selectedAccount = useMemo(() => {
    if (queueCases.length === 0) return null;
    return (
      queueCases.find((c) => c.loanId === selectedLoanId) || queueCases[0]
    );
  }, [queueCases, selectedLoanId]);

  const draftStatus: RecoveryStatus =
    draftEdits && selectedAccount && draftEdits.loanId === selectedAccount.loanId
      ? draftEdits.status
      : (selectedAccount?.recoveryStatus ?? 'Active Recovery');

  const draftFollowUp: string =
    draftEdits && selectedAccount && draftEdits.loanId === selectedAccount.loanId
      ? draftEdits.nextFollowUpDate
      : (selectedAccount?.nextFollowUpDate ?? '');

  const selectedContacts = useMemo(() => {
    if (!data || !selectedAccount) return [];
    return data.contacts.filter((c) => c.loanId === selectedAccount.loanId);
  }, [data, selectedAccount]);

  const stats = useMemo(() => {
    const accounts = data?.accounts ?? [];
    const inRecovery = accounts.filter((a) => a.inRecoveryQueue);
    const promises = accounts.filter((a) => a.recoveryStatus === 'Promise to Pay');
    const recoveryExposure = inRecovery.reduce(
      (sum, a) => sum + a.shortfallAmount,
      0,
    );
    return {
      recoveryCount: inRecovery.length,
      totalOverdueCount: accounts.length,
      recoveryExposure,
      promisesCount: promises.length,
      contactsCount: data?.contacts.length ?? 0,
    };
  }, [data]);

  const handleSelectCase = (loanId: string) => {
    setSelectedLoanId(loanId);
    setFeedback(null);
    setSearchParams({ loan: loanId }, { replace: true });
  };

  const handleSaveStatus = async () => {
    if (!selectedAccount || savingStatus) return;
    setSavingStatus(true);
    setFeedback(null);
    try {
      const result = await updateRecoveryCaseStatus({
        loanId: selectedAccount.loanId,
        status: draftStatus,
        nextFollowUpDate: draftFollowUp,
      });
      setData(result.data);
      setDraftEdits(null);
      setFeedback(
        `Updated ${selectedAccount.loanId} status to "${draftStatus}".`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update case status.',
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const handleEscalateCase = async () => {
    if (!selectedAccount || escalating) return;
    setEscalating(true);
    setFeedback(null);
    try {
      const result = await escalateToRecovery(selectedAccount.loanId);
      setData(result.data);
      setFeedback(
        `${selectedAccount.loanId} moved into active Debt Recovery queue.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to escalate case.');
    } finally {
      setEscalating(false);
    }
  };

  const handleLogContact = async (payload: LogContactPayload) => {
    const result = await logRecoveryContact(payload);
    setData(result.data);
    setDraftEdits(null);
    setFeedback(
      `Recorded ${payload.channel.toLowerCase()} outcome (${payload.outcome}) for ${payload.loanId}.`,
    );
  };

  return (
    <main className="content">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>Debt recovery</h1>
          <p className="muted">
            Coordinate Day 5+ recovery follow-ups, borrower contact history, and payment commitments.
          </p>
        </div>
        <div className="rec-heading-actions">
          <Link className="secondary-button" to="/admin/overdue">
            ← Overdue accounts
          </Link>
          <button
            type="button"
            className="primary-button"
            disabled={!selectedAccount}
            onClick={() => setShowContactModal(true)}
          >
            <PhoneCall size={15} />
            <span>Log recovery action</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="rec-feedback-banner" role="status">
          <CheckCircle2 size={16} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <section className="card rec-error-card" role="alert">
          <div className="rec-error-info">
            <AlertTriangle size={18} />
            <div>
              <b>Could not load debt recovery workspace</b>
              <p className="muted">{error}</p>
            </div>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setReloadTick((n) => n + 1)}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </section>
      )}

      {/* Loading State */}
      {loading && (
        <div className="rec-kpi-grid" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div className="card rec-kpi-card rec-skeleton" key={i}>
              <div className="rec-skel-line short" />
              <div className="rec-skel-line big" />
              <div className="rec-skel-line medium" />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && data && (
        <>
          {/* KPI Grid */}
          <div className="rec-kpi-grid">
            <div className="card rec-kpi-card">
              <div className="rec-kpi-top">
                <span className="rec-icon-box tone-red">
                  <ShieldAlert size={16} />
                </span>
                <span>Active recovery cases</span>
              </div>
              <div className="rec-kpi-value">{stats.recoveryCount}</div>
              <div className="rec-kpi-sub">
                Out of {stats.totalOverdueCount} total overdue accounts
              </div>
            </div>

            <div className="card rec-kpi-card">
              <div className="rec-kpi-top">
                <span className="rec-icon-box tone-red">
                  <AlertTriangle size={16} />
                </span>
                <span>Recovery shortfall</span>
              </div>
              <div className="rec-kpi-value">
                {formatLkr(stats.recoveryExposure)}
              </div>
              <div className="rec-kpi-sub">Escalated Day 5+ arrears</div>
            </div>

            <div className="card rec-kpi-card">
              <div className="rec-kpi-top">
                <span className="rec-icon-box tone-amber">
                  <CalendarClock size={16} />
                </span>
                <span>Promises to pay</span>
              </div>
              <div className="rec-kpi-value">{stats.promisesCount}</div>
              <div className="rec-kpi-sub">Scheduled borrower commitments</div>
            </div>

            <div className="card rec-kpi-card">
              <div className="rec-kpi-top">
                <span className="rec-icon-box tone-green">
                  <ClipboardList size={16} />
                </span>
                <span>Logged contacts</span>
              </div>
              <div className="rec-kpi-value">{stats.contactsCount}</div>
              <div className="rec-kpi-sub">Calls, visits &amp; follow-ups recorded</div>
            </div>
          </div>

          {/* Scope Tabs & Filters */}
          <div className="rec-toolbar">
            <div className="tabs rec-scope-tabs" role="tablist" aria-label="Recovery queue scope">
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'recovery'}
                className={scope === 'recovery' ? 'selected' : ''}
                onClick={() => setScope('recovery')}
              >
                Recovery queue ({stats.recoveryCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                className={scope === 'all' ? 'selected' : ''}
                onClick={() => setScope('all')}
              >
                All overdue ({stats.totalOverdueCount})
              </button>
            </div>

            <div className="rec-filters">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="⌕  Search loan, customer or officer"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'All statuses' | RecoveryStatus)
                }
                aria-label="Filter by recovery status"
              >
                <option value="All statuses">All statuses</option>
                {RECOVERY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Master-Detail Workspace */}
          <div className="rec-workspace-grid">
            {/* Left Queue Column */}
            <aside className="rec-queue-col">
              {queueCases.map((item) => {
                const isSelected = selectedAccount?.loanId === item.loanId;
                return (
                  <button
                    key={item.loanId}
                    type="button"
                    className={`card rec-queue-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelectCase(item.loanId)}
                  >
                    <div className="rec-queue-top">
                      <div>
                        <b>{item.customerName}</b>
                        <small>
                          {item.loanId} · {item.customerId}
                        </small>
                      </div>
                      <span
                        className={`status ${
                          item.missedDays >= 5 ? 'status-overdue' : 'rec-badge-amber'
                        }`}
                      >
                        {item.missedDays}d missed
                      </span>
                    </div>

                    <div className="rec-queue-metrics">
                      <div>
                        <span>Shortfall</span>
                        <strong>{formatLkr(item.shortfallAmount)}</strong>
                      </div>
                      <div>
                        <span>Balance</span>
                        <strong>{formatLkr(item.remainingBalance)}</strong>
                      </div>
                    </div>

                    <div className="rec-queue-footer">
                      <span className={recoveryStatusClass(item.recoveryStatus)}>
                        {item.recoveryStatus}
                      </span>
                      <small>Follow-up: {formatShortDate(item.nextFollowUpDate)}</small>
                    </div>
                  </button>
                );
              })}

              {queueCases.length === 0 && (
                <div className="card rec-empty-queue">
                  <p className="muted">No recovery cases match the current filters.</p>
                  {scope === 'recovery' && stats.totalOverdueCount > 0 && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setScope('all')}
                    >
                      View all overdue accounts
                    </button>
                  )}
                </div>
              )}
            </aside>

            {/* Right Selected Case Detail & Contact History */}
            <section className="rec-detail-col">
              {selectedAccount ? (
                <>
                  <div className="card rec-detail-card">
                    <div className="rec-detail-head">
                      <div>
                        <div className="rec-detail-title-row">
                          <h2>
                            {selectedAccount.customerName} · {selectedAccount.loanId}
                          </h2>
                          <span className={recoveryStatusClass(selectedAccount.recoveryStatus)}>
                            {selectedAccount.recoveryStatus}
                          </span>
                        </div>
                        <p className="muted">
                          {selectedAccount.customerId} · {selectedAccount.address}
                        </p>
                      </div>

                      <div className="rec-detail-links">
                        <a
                          className="secondary-button"
                          href={`tel:${selectedAccount.mobile.replace(/\s+/g, '')}`}
                        >
                          <Phone size={15} />
                          <span>{selectedAccount.mobile}</span>
                        </a>
                        <Link
                          className="secondary-button"
                          to={`/admin/customers/${selectedAccount.customerId}`}
                        >
                          Customer profile
                        </Link>
                      </div>
                    </div>

                    {/* Escalation Banner */}
                    {selectedAccount.inRecoveryQueue ? (
                      <div className="rec-escalation-strip is-escalated">
                        <ShieldAlert size={16} />
                        <span>
                          <b>Day 5 Escalation active</b> — SMS alerts logged for Company Owner &amp; Borrower
                          {selectedAccount.day5SmsSentAt ? ` (${selectedAccount.day5SmsSentAt})` : ''}.
                        </span>
                      </div>
                    ) : (
                      <div className="rec-escalation-strip is-watch">
                        <AlertTriangle size={16} />
                        <span>
                          <b>Day 4 Watchlist</b> — Email reminder sent; not yet handed off to Debt Recovery.
                        </span>
                        <button
                          type="button"
                          className="rec-mini-escalate"
                          disabled={escalating}
                          onClick={() => void handleEscalateCase()}
                        >
                          {escalating ? 'Escalating…' : 'Escalate to recovery'}
                        </button>
                      </div>
                    )}

                    {/* Summary Metrics */}
                    <div className="rec-detail-metrics">
                      <div>
                        <span>Overdue shortfall</span>
                        <strong className="is-red">
                          {formatLkr(selectedAccount.shortfallAmount, 2)}
                        </strong>
                      </div>
                      <div>
                        <span>Remaining balance</span>
                        <strong>{formatLkr(selectedAccount.remainingBalance, 2)}</strong>
                      </div>
                      <div>
                        <span>Daily installment</span>
                        <strong>{formatLkr(selectedAccount.dailyInstallment, 2)}</strong>
                      </div>
                      <div>
                        <span>Assigned officer</span>
                        <strong className="rec-officer">
                          <UserCheck size={14} /> {selectedAccount.assignedOfficer}
                        </strong>
                      </div>
                    </div>

                    {/* Status & Follow-up Update Form */}
                    <div className="rec-status-bar">
                      <label>
                        <span>Case status</span>
                        <select
                          value={draftStatus}
                          onChange={(e) =>
                            setDraftEdits({
                              loanId: selectedAccount.loanId,
                              status: e.target.value as RecoveryStatus,
                              nextFollowUpDate: draftFollowUp,
                            })
                          }
                          disabled={savingStatus}
                        >
                          {RECOVERY_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        <span>Next follow-up date</span>
                        <input
                          type="date"
                          value={draftFollowUp}
                          onChange={(e) =>
                            setDraftEdits({
                              loanId: selectedAccount.loanId,
                              status: draftStatus,
                              nextFollowUpDate: e.target.value,
                            })
                          }
                          disabled={savingStatus}
                        />
                      </label>

                      <div className="rec-status-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => void handleSaveStatus()}
                          disabled={savingStatus}
                        >
                          {savingStatus ? 'Updating…' : 'Update case'}
                        </button>
                        <button
                          type="button"
                          className="primary-button"
                          onClick={() => setShowContactModal(true)}
                        >
                          <PhoneCall size={15} />
                          <span>Log contact</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Contact History Timeline */}
                  <div className="card rec-history-card">
                    <div className="rec-history-head">
                      <div>
                        <h3>Contact history</h3>
                        <p className="muted">
                          Chronological calls, field visits, and commitments for {selectedAccount.loanId}
                        </p>
                      </div>
                      <Link className="text-button" to="/admin/payments">
                        View payments →
                      </Link>
                    </div>

                    {selectedContacts.length > 0 ? (
                      <div className="rec-timeline">
                        {selectedContacts.map((entry) => (
                          <article className="rec-timeline-item" key={entry.contactId}>
                            <div className="rec-timeline-top">
                              <div className="rec-channel-badge">
                                <ChannelIcon channel={entry.channel} />
                                <b>{entry.channel}</b>
                                <span>· {entry.officerName}</span>
                              </div>
                              <div className="rec-timeline-meta">
                                <span className={outcomeBadgeClass(entry.outcome)}>
                                  {entry.outcome}
                                </span>
                                <small>{entry.contactDate}</small>
                              </div>
                            </div>

                            <p className="rec-timeline-notes">{entry.notes}</p>

                            {(entry.promisedAmount || entry.nextFollowUpDate) && (
                              <div className="rec-timeline-chips">
                                {entry.promisedAmount !== undefined && (
                                  <span>
                                    Promised: <b>{formatLkr(entry.promisedAmount, 2)}</b>
                                  </span>
                                )}
                                {entry.nextFollowUpDate && (
                                  <span>
                                    Next follow-up:{' '}
                                    <b>{formatShortDate(entry.nextFollowUpDate)}</b>
                                  </span>
                                )}
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="rec-empty-history">
                        <p className="muted">
                          No recovery contacts logged for {selectedAccount.loanId} yet.
                        </p>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => setShowContactModal(true)}
                        >
                          Log first contact
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="card rec-empty-detail">
                  <ShieldAlert size={24} />
                  <p className="muted">
                    Select an overdue account from the queue to review details and log recovery actions.
                  </p>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {showContactModal && selectedAccount && (
        <LogContactModal
          account={selectedAccount}
          onClose={() => setShowContactModal(false)}
          onSubmit={handleLogContact}
        />
      )}
    </main>
  );
};

export default DebtRecovery;
