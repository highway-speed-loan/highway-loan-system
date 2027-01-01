import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  RefreshCw,
  Users,
} from 'lucide-react';
import { formatLkr, type DashboardSummary } from '../data/reportsData';
import { fetchDashboardSummary } from '../services/dashboardService';
import './Dashboard.css';

function computeNiceMax(values: number[]): number {
  const peak = Math.max(0, ...values);
  if (peak <= 0) return 1000;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  const normalized = peak / magnitude;
  const step = normalized <= 2 ? 0.5 : normalized <= 5 ? 1 : 2;
  return Math.ceil(peak / (magnitude * step)) * magnitude * step;
}

const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchDashboardSummary(controller.signal);
        if (!cancelled) {
          setSummary(result.data);
        }
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load dashboard summary right now.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    const handleStoreUpdate = () => setReloadTick((n) => n + 1);
    window.addEventListener('loan-store-updated', handleStoreUpdate);
    window.addEventListener('storage', handleStoreUpdate);

    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener('loan-store-updated', handleStoreUpdate);
      window.removeEventListener('storage', handleStoreUpdate);
    };
  }, [reloadTick]);

  const maxChartAmount = useMemo(() => {
    if (!summary || summary.dailyCollections.length === 0) return 7000;
    return computeNiceMax(summary.dailyCollections.map((item) => item.amount));
  }, [summary]);

  return (
    <main className="content">
      {/* Header matching Loans page */}
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">
            A clear picture of today’s collections, customers and follow-ups.
          </p>
        </div>
        <Link className="primary-button" to="/admin/customers/new">
          <b>＋</b> New borrower
        </Link>
      </div>

      {/* Error State */}
      {error && (
        <section className="card dash-error-card" role="alert">
          <div className="dash-error-info">
            <AlertTriangle size={18} />
            <div>
              <b>Could not load dashboard metrics</b>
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

      {/* Loading Skeleton */}
      {loading && (
        <div className="dash-kpi-grid" aria-busy="true">
          {[0, 1, 2, 3].map((idx) => (
            <div className="card dash-kpi-card dash-skeleton" key={idx}>
              <div className="dash-skel-line short" />
              <div className="dash-skel-line big" />
              <div className="dash-skel-line medium" />
            </div>
          ))}
        </div>
      )}

      {/* Loaded Dashboard Content */}
      {!loading && !error && summary && (
        <>
          {/* Top 4 KPI Cards */}
          <div className="dash-kpi-grid">
            <div className="card dash-kpi-card">
              <div className="dash-kpi-top">
                <span className="dash-icon-box icon-red">
                  <Landmark size={16} />
                </span>
                <span>Outstanding balance</span>
              </div>
              <div className="dash-kpi-value">
                {formatLkr(summary.outstandingBalance)}
              </div>
              <div className="dash-kpi-sub">
                Across {summary.activeLoansCount} active{' '}
                {summary.activeLoansCount === 1 ? 'loan' : 'loans'}
              </div>
            </div>

            <div className="card dash-kpi-card">
              <div className="dash-kpi-top">
                <span className="dash-icon-box icon-green">
                  <CreditCard size={16} />
                </span>
                <span>Collected today</span>
              </div>
              <div className="dash-kpi-value">
                {formatLkr(summary.collectedToday)}
              </div>
              <div className="dash-kpi-sub">
                {summary.paymentsTodayCount}{' '}
                {summary.paymentsTodayCount === 1 ? 'payment' : 'payments'} ·{' '}
                {summary.referenceDateLabel}
              </div>
            </div>

            <div className="card dash-kpi-card">
              <div className="dash-kpi-top">
                <span className="dash-icon-box icon-red">
                  <Users size={16} />
                </span>
                <span>Pending approvals</span>
              </div>
              <div className="dash-kpi-value">{summary.pendingApprovalsCount}</div>
              <div className="dash-kpi-sub">Awaiting admin review</div>
            </div>

            <div className="card dash-kpi-card">
              <div className="dash-kpi-top">
                <span className="dash-icon-box icon-amber">
                  <Clock size={16} />
                </span>
                <span>Overdue installments</span>
              </div>
              <div className="dash-kpi-value">
                {formatLkr(summary.overdueInstallmentsAmount)}
              </div>
              <div className="dash-kpi-sub">
                {summary.overdueAccountsCount}{' '}
                {summary.overdueAccountsCount === 1 ? 'account requires' : 'accounts require'}{' '}
                follow-up
              </div>
            </div>
          </div>

          {/* 3 Quick-Action Cards */}
          <div className="dash-action-grid">
            <div className="card dash-action-card">
              <div className="dash-action-title">
                {summary.overdueAccountsCount} overdue{' '}
                {summary.overdueAccountsCount === 1 ? 'account' : 'accounts'}
              </div>
              <Link
                to="/admin/overdue"
                className="dash-action-link"
              >
                Review overdue accounts <ArrowRight size={14} />
              </Link>
            </div>

            <div className="card dash-action-card">
              <div className="dash-action-title">
                {summary.pendingApprovalsCount} loan{' '}
                {summary.pendingApprovalsCount === 1 ? 'request' : 'requests'}
              </div>
              <Link to="/admin/approvals" className="dash-action-link">
                Review pending approvals <ArrowRight size={14} />
              </Link>
            </div>

            <div className="card dash-action-card">
              <div className="dash-action-title">Office print queue</div>
              <Link to="/admin/payments/receipts" className="dash-action-link">
                Open receipt workspace <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Middle Analytics Grid */}
          <div className="dash-middle-grid">
            <section className="card dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Daily collections</h2>
                  <p className="muted">{summary.dailyCollectionsRangeLabel}</p>
                </div>
                <Link to="/admin/reports?type=collections&period=weekly" className="dash-pill">
                  Last 7 days →
                </Link>
              </div>

              {summary.dailyCollections.length > 0 ? (
                <div className="dash-chart">
                  <div className="dash-y-axis">
                    <span>{maxChartAmount.toLocaleString('en-LK')}</span>
                    <span>{Math.round(maxChartAmount / 2).toLocaleString('en-LK')}</span>
                    <span>0</span>
                  </div>
                  <div
                    className="dash-bars"
                    style={{
                      gridTemplateColumns: `repeat(${summary.dailyCollections.length}, 1fr)`,
                    }}
                  >
                    {summary.dailyCollections.map((item) => {
                      const heightPercent = Math.round(
                        (item.amount / maxChartAmount) * 100,
                      );
                      return (
                        <div className="dash-bar-col" key={item.day}>
                          <span
                            className={`dash-bar-val ${item.isToday ? 'is-today' : ''}`}
                          >
                            {item.amount.toLocaleString('en-LK')}
                          </span>
                          <div className="dash-bar-track">
                            <div
                              className="dash-bar-fill"
                              style={{ height: `${heightPercent}%` }}
                              title={`${item.day}: ${formatLkr(item.amount)}`}
                            />
                          </div>
                          <span
                            className={`dash-bar-day ${item.isToday ? 'is-today' : ''}`}
                          >
                            {item.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="dash-empty-chart">
                  No daily collection entries recorded yet.
                </div>
              )}
            </section>

            <section className="card dash-panel dash-position">
              <div>
                <h2>Collection position</h2>
                <p className="muted">{summary.collectionPosition.periodLabel}</p>

                <div className="dash-stat-list">
                  <div className="dash-stat-row">
                    <span>Scheduled to date</span>
                    <strong>
                      {formatLkr(summary.collectionPosition.scheduledToDate)}
                    </strong>
                  </div>
                  <div className="dash-stat-row">
                    <span>Collected to date</span>
                    <strong>
                      {formatLkr(summary.collectionPosition.collectedToDate)}
                    </strong>
                  </div>
                  <div className="dash-stat-row">
                    <span>Collection rate</span>
                    <span className="status status-current">
                      {summary.collectionPosition.collectionRate.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="dash-progress-track">
                  <div
                    className="dash-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.max(0, summary.collectionPosition.collectionRate))}%`,
                    }}
                  />
                </div>
              </div>

              {summary.overdueAccountsCount > 0 ? (
                <Link
                  to="/admin/overdue"
                  className="dash-warning-banner"
                >
                  <AlertTriangle size={16} />
                  <span>
                    {summary.overdueAccountsCount} overdue{' '}
                    {summary.overdueAccountsCount === 1 ? 'account' : 'accounts'} · View overdue →
                  </span>
                </Link>
              ) : (
                <div className="dash-ok-banner">
                  <CheckCircle2 size={16} />
                  <span>All active loans are currently on schedule</span>
                </div>
              )}
            </section>
          </div>

          {/* Recent Payments Table matching Loans table styling */}
          <section className="card register">
            <div className="dash-table-head">
              <div>
                <h2>Recent payments</h2>
                <p className="muted">Latest recorded collections</p>
              </div>
              <Link to="/admin/payments" className="secondary-button">
                View all payments →
              </Link>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Payment / Receipt</th>
                    <th>Customer</th>
                    <th>Loan</th>
                    <th>Amount (LKR)</th>
                    <th>Recorded</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentPayments.map((payment) => (
                    <tr key={payment.paymentId}>
                      <td>
                        <Link
                          className="dash-row-link"
                          to={`/admin/payments/receipts?receipt=${payment.receiptId}`}
                        >
                          <b>{payment.paymentId}</b>
                          <small>{payment.receiptId}</small>
                        </Link>
                      </td>
                      <td>
                        <Link
                          className="dash-row-link"
                          to={`/admin/customers/${payment.customerId}`}
                        >
                          <b>{payment.customerName}</b>
                        </Link>
                      </td>
                      <td>{payment.loanId}</td>
                      <td className="dash-num">
                        <b>
                          {payment.amount.toLocaleString('en-LK', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </b>
                      </td>
                      <td>{payment.recordedAt}</td>
                      <td>
                        <span className="status status-current">
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {summary.recentPayments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="empty-row">
                        No recent payments recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
};

export default Dashboard;
