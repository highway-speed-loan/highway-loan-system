import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  Mail,
  MessageSquareWarning,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import LogContactModal from '../components/Overdue/LogContactModal';
import {
  formatShortDate,
  type EscalationStage,
  type LogContactPayload,
  type OverdueAccount,
  type OverdueOverviewData,
} from '../data/overdueData';
import { formatLkr } from '../data/reportsData';
import {
  escalateToRecovery,
  fetchOverdueOverview,
  logRecoveryContact,
} from '../services/overdueService';
import './OverdueAccounts.css';

type StageFilter = 'All stages' | EscalationStage;
type SortKey = 'missedDays' | 'shortfall' | 'balance';

function stageBadgeClass(stage: EscalationStage): string {
  if (stage === 'Day 4 Reminder') return 'status ovd-badge-amber';
  return 'status status-overdue';
}

const OverdueAccounts: React.FC = () => {
  const navigate = useNavigate();

  const [data, setData] = useState<OverdueOverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<StageFilter>('All stages');
  const [sortBy, setSortBy] = useState<SortKey>('missedDays');

  const [contactModalAccount, setContactModalAccount] =
    useState<OverdueAccount | null>(null);
  const [escalatingLoanId, setEscalatingLoanId] = useState<string | null>(null);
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
              : 'Unable to load overdue accounts right now.',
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

  const visibleAccounts = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();

    return [...data.accounts]
      .filter((acc) => {
        const matchesSearch =
          !query ||
          `${acc.loanId} ${acc.customerId} ${acc.customerName} ${acc.nic} ${acc.mobile}`
            .toLowerCase()
            .includes(query);
        const matchesStage =
          stageFilter === 'All stages' || acc.escalationStage === stageFilter;
        return matchesSearch && matchesStage;
      })
      .sort((a, b) => {
        if (sortBy === 'shortfall') return b.shortfallAmount - a.shortfallAmount;
        if (sortBy === 'balance') return b.remainingBalance - a.remainingBalance;
        return b.missedDays - a.missedDays;
      });
  }, [data, search, stageFilter, sortBy]);

  const stats = useMemo(() => {
    const accounts = data?.accounts ?? [];
    const totalShortfall = accounts.reduce((sum, a) => sum + a.shortfallAmount, 0);
    const totalBalanceAtRisk = accounts.reduce((sum, a) => sum + a.remainingBalance, 0);
    const day5Count = accounts.filter(
      (a) => a.missedDays >= 5 || a.inRecoveryQueue,
    ).length;
    const day4Count = accounts.length - day5Count;
    return {
      totalAccounts: accounts.length,
      totalShortfall,
      totalBalanceAtRisk,
      day5Count,
      day4Count,
      alertsCount: data?.alerts.length ?? 0,
    };
  }, [data]);

  const handleEscalate = async (loanId: string) => {
    setEscalatingLoanId(loanId);
    setFeedback(null);
    try {
      const result = await escalateToRecovery(loanId);
      setData(result.data);
      setFeedback(
        `${loanId} escalated to Debt Recovery with Day 5 Owner & Customer SMS alerts logged.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to escalate account.');
    } finally {
      setEscalatingLoanId(null);
    }
  };

  const handleLogContact = async (payload: LogContactPayload) => {
    const result = await logRecoveryContact(payload);
    setData(result.data);
    setFeedback(
      `Logged ${payload.channel.toLowerCase()} for ${payload.loanId} (${payload.outcome}).`,
    );
  };

  return (
    <main className="content">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>Overdue accounts</h1>
          <p className="muted">
            Monitor consecutive missed installments, Day 4 email reminders, and Day 5 recovery escalations.
          </p>
        </div>
        <div className="ovd-heading-actions">
          <Link className="secondary-button" to="/admin/reports?type=defaults">
            Defaults report
          </Link>
          <Link className="primary-button" to="/admin/recovery">
            <ShieldAlert size={16} />
            <span>Debt recovery ({stats.day5Count})</span>
          </Link>
        </div>
      </div>

      {/* Action Feedback */}
      {feedback && (
        <div className="ovd-feedback-banner" role="status">
          <Bell size={16} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <section className="card ovd-error-card" role="alert">
          <div className="ovd-error-info">
            <AlertTriangle size={18} />
            <div>
              <b>Could not load overdue accounts</b>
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
        <div className="ovd-kpi-grid" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div className="card ovd-kpi-card ovd-skeleton" key={i}>
              <div className="ovd-skel-line short" />
              <div className="ovd-skel-line big" />
              <div className="ovd-skel-line medium" />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && data && (
        <>
          {/* KPI Cards */}
          <div className="ovd-kpi-grid">
            <div className="card ovd-kpi-card">
              <div className="ovd-kpi-top">
                <span className="ovd-icon-box tone-red">
                  <AlertTriangle size={16} />
                </span>
                <span>Overdue accounts</span>
              </div>
              <div className="ovd-kpi-value">{stats.totalAccounts}</div>
              <div className="ovd-kpi-sub">
                {stats.day5Count} escalated (Day 5+) · {stats.day4Count} Day 4 reminder
              </div>
            </div>

            <div className="card ovd-kpi-card">
              <div className="ovd-kpi-top">
                <span className="ovd-icon-box tone-red">
                  <Clock size={16} />
                </span>
                <span>Total overdue shortfall</span>
              </div>
              <div className="ovd-kpi-value">{formatLkr(stats.totalShortfall)}</div>
              <div className="ovd-kpi-sub">Unpaid scheduled installments</div>
            </div>

            <div className="card ovd-kpi-card">
              <div className="ovd-kpi-top">
                <span className="ovd-icon-box tone-amber">
                  <ShieldAlert size={16} />
                </span>
                <span>Portfolio at risk</span>
              </div>
              <div className="ovd-kpi-value">{formatLkr(stats.totalBalanceAtRisk)}</div>
              <div className="ovd-kpi-sub">Remaining principal &amp; interest</div>
            </div>

            <div className="card ovd-kpi-card">
              <div className="ovd-kpi-top">
                <span className="ovd-icon-box tone-neutral">
                  <Bell size={16} />
                </span>
                <span>Escalation alerts</span>
              </div>
              <div className="ovd-kpi-value">{stats.alertsCount}</div>
              <div className="ovd-kpi-sub">Day 4 email &amp; Day 5 SMS notifications</div>
            </div>
          </div>

          {/* Escalation Policy Strip */}
          <div className="ovd-policy-strip">
            <div className="ovd-policy-item">
              <span className="status ovd-badge-amber">Day 4 Rule</span>
              <span>
                Reminder email indicator triggered for borrower on the 4th consecutive missed day.
              </span>
            </div>
            <div className="ovd-policy-item">
              <span className="status status-overdue">Day 5 Escalation</span>
              <span>
                SMS alerts triggered for both Company Owner and Customer, followed by Debt Recovery handoff.
              </span>
            </div>
          </div>

          {/* Overdue Register Table */}
          <section className="card register">
            <div className="filters">
              <input
                className="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="⌕  Search loan ID, customer name, NIC or mobile"
              />
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value as StageFilter)}
                aria-label="Filter by escalation stage"
              >
                <option value="All stages">All stages</option>
                <option value="Day 4 Reminder">Day 4 Reminder</option>
                <option value="Day 5 Escalated">Day 5 Escalated</option>
                <option value="In Recovery">In Recovery</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort overdue accounts"
              >
                <option value="missedDays">Most missed days</option>
                <option value="shortfall">Highest shortfall</option>
                <option value="balance">Highest balance</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Loan / Customer</th>
                    <th>Missed Days</th>
                    <th>Shortfall (LKR)</th>
                    <th>Balance (LKR)</th>
                    <th>Notifications</th>
                    <th>Stage</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAccounts.map((acc) => {
                    const lastContact = data.contacts.find(
                      (c) => c.loanId === acc.loanId,
                    );
                    return (
                      <tr key={acc.loanId}>
                        <td>
                          <Link
                            className="ovd-row-link"
                            to={`/admin/customers/${acc.customerId}`}
                          >
                            <b>
                              {acc.loanId} · {acc.customerName}
                            </b>
                            <small>
                              {acc.customerId} · {acc.mobile}
                            </small>
                          </Link>
                        </td>
                        <td>
                          <b className="ovd-missed-count">
                            {acc.missedDays} days
                          </b>
                          <small className="ovd-cell-sub">
                            Last paid {acc.lastPaymentDate}
                          </small>
                        </td>
                        <td className="ovd-num">
                          <b>{formatLkr(acc.shortfallAmount, 2)}</b>
                          <small className="ovd-cell-sub">
                            Daily: {formatLkr(acc.dailyInstallment)}
                          </small>
                        </td>
                        <td className="ovd-num">
                          {formatLkr(acc.remainingBalance, 2)}
                        </td>
                        <td>
                          <div className="ovd-alert-pills">
                            {acc.day4EmailSentAt && (
                              <span
                                className="ovd-mini-pill amber"
                                title={`Sent ${acc.day4EmailSentAt}`}
                              >
                                <Mail size={12} /> Day 4 Email
                              </span>
                            )}
                            {acc.day5SmsSentAt && (
                              <span
                                className="ovd-mini-pill red"
                                title={`Sent ${acc.day5SmsSentAt}`}
                              >
                                <MessageSquareWarning size={12} /> Day 5 SMS (Owner &amp; Cust)
                              </span>
                            )}
                          </div>
                          {lastContact && (
                            <small className="ovd-cell-sub">
                              Follow-up: {formatShortDate(acc.nextFollowUpDate)}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className={stageBadgeClass(acc.escalationStage)}>
                            {acc.escalationStage}
                          </span>
                        </td>
                        <td>
                          <div className="ovd-row-actions">
                            <button
                              type="button"
                              className="ovd-inline-btn"
                              onClick={() => setContactModalAccount(acc)}
                            >
                              <PhoneCall size={13} />
                              <span>Log contact</span>
                            </button>
                            {acc.inRecoveryQueue ? (
                              <button
                                type="button"
                                className="ovd-inline-btn accent"
                                onClick={() =>
                                  navigate(`/admin/recovery?loan=${acc.loanId}`)
                                }
                              >
                                <span>Recovery</span>
                                <ArrowRight size={13} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="ovd-inline-btn accent"
                                disabled={escalatingLoanId === acc.loanId}
                                onClick={() => void handleEscalate(acc.loanId)}
                              >
                                <span>
                                  {escalatingLoanId === acc.loanId
                                    ? 'Escalating…'
                                    : 'Escalate'}
                                </span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleAccounts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="empty-row">
                        {data.accounts.length === 0
                          ? 'No overdue accounts right now. All loans are on schedule.'
                          : 'No overdue accounts match your search or filter.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="register-footer">
              <span>
                Showing {visibleAccounts.length} of {data.accounts.length} overdue accounts ·{' '}
                {data.referenceDateLabel}
              </span>
              <span>Colombo branch · LKR</span>
            </div>
          </section>

          {/* Automated Notification Log */}
          <section className="card ovd-alerts-card">
            <div className="ovd-alerts-head">
              <div>
                <h2>Recent escalation alerts</h2>
                <p className="muted">
                  Automated Day 4 email reminders and Day 5 SMS alerts logged for audit visibility.
                </p>
              </div>
              <span className="status status-settled">
                {data.alerts.length} alerts logged
              </span>
            </div>

            <div className="ovd-alerts-list">
              {data.alerts.map((alert) => (
                <div className="ovd-alert-row" key={alert.alertId}>
                  <div className="ovd-alert-left">
                    <span
                      className={`status ${
                        alert.type.startsWith('Day 5')
                          ? 'status-overdue'
                          : 'ovd-badge-amber'
                      }`}
                    >
                      {alert.type}
                    </span>
                    <div>
                      <b>
                        {alert.loanId} · {alert.customerName}
                      </b>
                      <small>Recipient: {alert.recipient}</small>
                    </div>
                  </div>
                  <div className="ovd-alert-right">
                    <span className="muted">{alert.sentAt}</span>
                    <span className="status status-current">{alert.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {contactModalAccount && (
        <LogContactModal
          account={contactModalAccount}
          onClose={() => setContactModalAccount(null)}
          onSubmit={handleLogContact}
        />
      )}
    </main>
  );
};

export default OverdueAccounts;
