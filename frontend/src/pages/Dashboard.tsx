import React from 'react';
import { Link } from 'react-router';
import {
  Landmark,
  CreditCard,
  Users,
  Clock,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import './Dashboard.css';

interface DailyCollection {
  day: string;
  amount: number;
  isToday?: boolean;
}

interface PaymentRecord {
  paymentId: string;
  receiptId: string;
  customer: string;
  loanId: string;
  amount: string;
  recorded: string;
  status: string;
}

const DAILY_COLLECTIONS: DailyCollection[] = [
  { day: '15 Oct', amount: 6250 },
  { day: '16 Oct', amount: 6250 },
  { day: '17 Oct', amount: 4600 },
  { day: '18 Oct', amount: 3300 },
  { day: '19 Oct', amount: 3300 },
  { day: '20 Oct', amount: 3300 },
  { day: '21 Oct', amount: 3300, isToday: true },
];

const RECENT_PAYMENTS: PaymentRecord[] = [
  {
    paymentId: 'PAY-1021-03',
    receiptId: 'RCP-1021-03',
    customer: 'Sunil Fernando',
    loanId: 'LN-1044',
    amount: '1,000.00',
    recorded: '21 Oct · 16:10',
    status: 'Recorded',
  },
  {
    paymentId: 'PAY-1021-02',
    receiptId: 'RCP-1021-02',
    customer: 'Sanduni Silva',
    loanId: 'LN-1045',
    amount: '1,100.00',
    recorded: '21 Oct · 15:45',
    status: 'Recorded',
  },
  {
    paymentId: 'PAY-1021-01',
    receiptId: 'RCP-1021-01',
    customer: 'Nimal Perera',
    loanId: 'LN-1048',
    amount: '1,200.00',
    recorded: '21 Oct · 09:20',
    status: 'Recorded',
  },
];

const Dashboard: React.FC = () => {
  const maxChartAmount = 7000;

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
        <Link className="primary-button" to="/admin/loans/new">
          <b>＋</b> New borrower
        </Link>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="dash-kpi-grid">
        <div className="card dash-kpi-card">
          <div className="dash-kpi-top">
            <span className="dash-icon-box icon-red">
              <Landmark size={16} />
            </span>
            <span>Outstanding balance</span>
          </div>
          <div className="dash-kpi-value">LKR 217,650</div>
          <div className="dash-kpi-sub">Across 5 active loans</div>
        </div>

        <div className="card dash-kpi-card">
          <div className="dash-kpi-top">
            <span className="dash-icon-box icon-green">
              <CreditCard size={16} />
            </span>
            <span>Collected today</span>
          </div>
          <div className="dash-kpi-value">LKR 3,300</div>
          <div className="dash-kpi-sub">3 payments · 21 Oct 2026</div>
        </div>

        <div className="card dash-kpi-card">
          <div className="dash-kpi-top">
            <span className="dash-icon-box icon-red">
              <Users size={16} />
            </span>
            <span>Pending approvals</span>
          </div>
          <div className="dash-kpi-value">2</div>
          <div className="dash-kpi-sub">Awaiting admin review</div>
        </div>

        <div className="card dash-kpi-card">
          <div className="dash-kpi-top">
            <span className="dash-icon-box icon-amber">
              <Clock size={16} />
            </span>
            <span>Overdue installments</span>
          </div>
          <div className="dash-kpi-value">LKR 13,450</div>
          <div className="dash-kpi-sub">2 accounts require follow-up</div>
        </div>
      </div>

      {/* 3 Quick-Action Cards */}
      <div className="dash-action-grid">
        <div className="card dash-action-card">
          <div className="dash-action-title">2 overdue accounts</div>
          <Link to="/admin/loans" className="dash-action-link">
            Review overdue accounts <ArrowRight size={14} />
          </Link>
        </div>

        <div className="card dash-action-card">
          <div className="dash-action-title">2 loan requests</div>
          <Link to="/admin/approvals" className="dash-action-link">
            Review pending approvals <ArrowRight size={14} />
          </Link>
        </div>

        <div className="card dash-action-card">
          <div className="dash-action-title">Office print queue</div>
          <Link to="/admin/loans" className="dash-action-link">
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
              <p className="muted">15–21 October 2026 · LKR</p>
            </div>
            <span className="dash-pill">Last 7 days</span>
          </div>

          <div className="dash-chart">
            <div className="dash-y-axis">
              <span>7,000</span>
              <span>3,500</span>
              <span>0</span>
            </div>
            <div className="dash-bars">
              {DAILY_COLLECTIONS.map((item) => {
                const heightPercent = Math.round(
                  (item.amount / maxChartAmount) * 100
                );
                return (
                  <div className="dash-bar-col" key={item.day}>
                    <span
                      className={`dash-bar-val ${item.isToday ? 'is-today' : ''}`}
                    >
                      {item.amount.toLocaleString()}
                    </span>
                    <div className="dash-bar-track">
                      <div
                        className="dash-bar-fill"
                        style={{ height: `${heightPercent}%` }}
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
        </section>

        <section className="card dash-panel dash-position">
          <div>
            <h2>Collection position</h2>
            <p className="muted">01–21 October 2026</p>

            <div className="dash-stat-list">
              <div className="dash-stat-row">
                <span>Scheduled to date</span>
                <strong>LKR 127,300</strong>
              </div>
              <div className="dash-stat-row">
                <span>Collected to date</span>
                <strong>LKR 113,850</strong>
              </div>
              <div className="dash-stat-row">
                <span>Collection rate</span>
                <span className="status status-current">89.4%</span>
              </div>
            </div>

            <div className="dash-progress-track">
              <div className="dash-progress-fill" style={{ width: '89.4%' }} />
            </div>
          </div>

          <Link to="/admin/loans" className="dash-warning-banner">
            <AlertTriangle size={16} />
            <span>2 overdue accounts · View overdue →</span>
          </Link>
        </section>
      </div>

      {/* Recent Payments Table matching Loans table styling */}
      <section className="card register">
        <div className="dash-table-head">
          <div>
            <h2>Recent payments</h2>
            <p className="muted">Latest recorded collections</p>
          </div>
          <Link to="/admin/loans" className="secondary-button">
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
              {RECENT_PAYMENTS.map((payment) => (
                <tr key={payment.paymentId}>
                  <td>
                    <b>{payment.paymentId}</b>
                    <small>{payment.receiptId}</small>
                  </td>
                  <td>
                    <b>{payment.customer}</b>
                  </td>
                  <td>{payment.loanId}</td>
                  <td>
                    <b>{payment.amount}</b>
                  </td>
                  <td>{payment.recorded}</td>
                  <td>
                    <span className="status status-current">
                      {payment.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};

export default Dashboard;