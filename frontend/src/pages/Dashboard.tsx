import React from 'react';
import {
  LayoutGrid,
  Users,
  Landmark,
  CreditCard,
  Clock,
  ShieldAlert,
  BarChart3,
  UserCog,
  Settings,
  Plus,
  ChevronDown,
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
  recordedAt: string;
  status: 'Recorded';
}

const dailyCollections: DailyCollection[] = [
  { day: '15 Oct', amount: 6250 },
  { day: '16 Oct', amount: 6250 },
  { day: '17 Oct', amount: 4600 },
  { day: '18 Oct', amount: 3300 },
  { day: '19 Oct', amount: 3300 },
  { day: '20 Oct', amount: 3300 },
  { day: '21 Oct', amount: 3300, isToday: true },
];

const recentPayments: PaymentRecord[] = [
  {
    paymentId: 'PAY-1021-03',
    receiptId: 'RCP-1021-03',
    customer: 'Sunil Fernando',
    loanId: 'LN-1044',
    amount: '1,000.00',
    recordedAt: '21 Oct · 16:10',
    status: 'Recorded',
  },
  {
    paymentId: 'PAY-1021-02',
    receiptId: 'RCP-1021-02',
    customer: 'Sanduni Silva',
    loanId: 'LN-1045',
    amount: '1,100.00',
    recordedAt: '21 Oct · 15:45',
    status: 'Recorded',
  },
  {
    paymentId: 'PAY-1021-01',
    receiptId: 'RCP-1021-01',
    customer: 'Nimal Perera',
    loanId: 'LN-1048',
    amount: '1,200.00',
    recordedAt: '21 Oct · 15:20',
    status: 'Recorded',
  },
];

const Dashboard: React.FC = () => {
  const maxChartValue = 7000;

  return (
    <div className="hsl-layout">
      {/* Left Sidebar */}
      <aside className="hsl-sidebar">
        <div>
          <div className="hsl-brand">
            <div className="hsl-brand-logo">HS</div>
            <div>
              <div className="hsl-brand-title">Highway Speed</div>
              <div className="hsl-brand-subtitle">LOAN MANAGEMENT</div>
            </div>
          </div>

          <nav className="hsl-nav">
            <a href="#dashboard" className="hsl-nav-item active">
              <LayoutGrid size={18} />
              <span>Dashboard</span>
            </a>
            <a href="#customers" className="hsl-nav-item">
              <Users size={18} />
              <span>Customers</span>
            </a>
            <a href="#loans" className="hsl-nav-item">
              <Landmark size={18} />
              <span>Loans</span>
            </a>
            <a href="#approvals" className="hsl-nav-subitem">
              Approvals · 2
            </a>
            <a href="#payments" className="hsl-nav-item">
              <CreditCard size={18} />
              <span>Payments</span>
            </a>
            <a href="#receipts" className="hsl-nav-subitem">
              Receipts &amp; printer
            </a>
            <a href="#overdue" className="hsl-nav-item">
              <Clock size={18} />
              <span>Overdue</span>
            </a>
            <a href="#recovery" className="hsl-nav-item">
              <ShieldAlert size={18} />
              <span>Recovery</span>
            </a>
            <a href="#reports" className="hsl-nav-item">
              <BarChart3 size={18} />
              <span>Reports</span>
            </a>
            <a href="#users" className="hsl-nav-item">
              <UserCog size={18} />
              <span>Users</span>
            </a>
            <a href="#settings" className="hsl-nav-item">
              <Settings size={18} />
              <span>Settings</span>
            </a>
          </nav>
        </div>

        <div className="hsl-sidebar-footer">
          <div className="hsl-branch-label">COLOMBO BRANCH</div>
          <div className="hsl-branch-meta">Sri Lanka · LKR</div>
          <div className="hsl-branch-meta">Secure staff workspace</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="hsl-main">
        {/* Top Header */}
        <header className="hsl-topbar">
          <div className="hsl-breadcrumb">Highway Speed Loan / Dashboard</div>
          <div className="hsl-topbar-right">
            <span className="hsl-date-badge">21 Oct 2026 · End of day</span>
            <div className="hsl-user-menu">
              <div className="hsl-avatar">DP</div>
              <div className="hsl-user-info">
                <div className="hsl-user-name">Dinesh Perera</div>
                <div className="hsl-user-role">Administrator</div>
              </div>
              <ChevronDown size={16} className="hsl-muted-icon" />
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="hsl-content">
          {/* Page Header */}
          <div className="hsl-page-header">
            <div>
              <h1 className="hsl-page-title">Dashboard</h1>
              <p className="hsl-page-subtitle">
                A clear picture of today&apos;s collections, customers and follow-ups.
              </p>
            </div>
            <button className="hsl-primary-btn">
              <Plus size={16} />
              <span>New borrower</span>
            </button>
          </div>

          {/* 4 KPI Stat Cards */}
          <section className="hsl-kpi-grid">
            <div className="hsl-card hsl-kpi-card">
              <div className="hsl-kpi-header">
                <span className="hsl-kpi-icon red">
                  <Landmark size={15} />
                </span>
                <span className="hsl-kpi-label">Outstanding balance</span>
              </div>
              <div className="hsl-kpi-value">LKR 217,650</div>
              <div className="hsl-kpi-footnote">Across 5 active loans</div>
            </div>

            <div className="hsl-card hsl-kpi-card">
              <div className="hsl-kpi-header">
                <span className="hsl-kpi-icon green">
                  <CreditCard size={15} />
                </span>
                <span className="hsl-kpi-label">Collected today</span>
              </div>
              <div className="hsl-kpi-value">LKR 3,300</div>
              <div className="hsl-kpi-footnote">3 payments · 21 Oct 2026</div>
            </div>

            <div className="hsl-card hsl-kpi-card">
              <div className="hsl-kpi-header">
                <span className="hsl-kpi-icon red">
                  <Users size={15} />
                </span>
                <span className="hsl-kpi-label">Pending approvals</span>
              </div>
              <div className="hsl-kpi-value">2</div>
              <div className="hsl-kpi-footnote">Awaiting admin review</div>
            </div>

            <div className="hsl-card hsl-kpi-card">
              <div className="hsl-kpi-header">
                <span className="hsl-kpi-icon amber">
                  <Clock size={15} />
                </span>
                <span className="hsl-kpi-label">Overdue installments</span>
              </div>
              <div className="hsl-kpi-value">LKR 13,450</div>
              <div className="hsl-kpi-footnote">2 accounts require follow-up</div>
            </div>
          </section>

          {/* 3 Action Quick-Links */}
          <section className="hsl-action-grid">
            <div className="hsl-card hsl-action-card">
              <div className="hsl-action-title">2 overdue accounts</div>
              <a href="#overdue" className="hsl-action-link">
                Review overdue accounts <ArrowRight size={14} />
              </a>
            </div>

            <div className="hsl-card hsl-action-card">
              <div className="hsl-action-title">2 loan requests</div>
              <a href="#approvals" className="hsl-action-link">
                Review pending approvals <ArrowRight size={14} />
              </a>
            </div>

            <div className="hsl-card hsl-action-card">
              <div className="hsl-action-title">Office print queue</div>
              <a href="#receipts" className="hsl-action-link">
                Open receipt workspace <ArrowRight size={14} />
              </a>
            </div>
          </section>

          {/* Middle Section: Chart & Collection Position */}
          <section className="hsl-middle-grid">
            {/* Daily Collections Bar Chart */}
            <div className="hsl-card hsl-chart-card">
              <div className="hsl-card-header">
                <div>
                  <h2 className="hsl-card-title">Daily collections</h2>
                  <p className="hsl-card-subtitle">15–21 October 2026 · LKR</p>
                </div>
                <span className="hsl-pill-badge">Last 7 days</span>
              </div>

              <div className="hsl-chart-body">
                <div className="hsl-y-axis">
                  <span>7,000</span>
                  <span>3,500</span>
                  <span>0</span>
                </div>

                <div className="hsl-bars-wrapper">
                  {dailyCollections.map((item) => {
                    const heightPercent = (item.amount / maxChartValue) * 100;
                    return (
                      <div key={item.day} className="hsl-bar-col">
                        <span className={`hsl-bar-val ${item.isToday ? 'today' : ''}`}>
                          {item.amount.toLocaleString()}
                        </span>
                        <div className="hsl-bar-track">
                          <div
                            className="hsl-bar-fill"
                            style={{ height: `${heightPercent}%` }}
                          />
                        </div>
                        <span className={`hsl-bar-day ${item.isToday ? 'today' : ''}`}>
                          {item.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Collection Position */}
            <div className="hsl-card hsl-position-card">
              <div>
                <h2 className="hsl-card-title">Collection position</h2>
                <p className="hsl-card-subtitle">01–21 October 2026</p>

                <div className="hsl-stat-rows">
                  <div className="hsl-stat-row">
                    <span>Scheduled to date</span>
                    <strong>LKR 127,300</strong>
                  </div>
                  <div className="hsl-stat-row">
                    <span>Collected to date</span>
                    <strong>LKR 113,850</strong>
                  </div>
                  <div className="hsl-stat-row">
                    <span>Collection rate</span>
                    <span className="hsl-green-badge">89.4%</span>
                  </div>
                </div>

                <div className="hsl-progress-track">
                  <div className="hsl-progress-fill" style={{ width: '89.4%' }} />
                </div>
              </div>

              <a href="#overdue" className="hsl-warning-banner">
                <AlertTriangle size={15} />
                <span>2 overdue accounts · View overdue →</span>
              </a>
            </div>
          </section>

          {/* Recent Payments Table */}
          <section className="hsl-card hsl-table-card">
            <div className="hsl-card-header">
              <div>
                <h2 className="hsl-card-title">Recent payments</h2>
                <p className="hsl-card-subtitle">Latest recorded collections</p>
              </div>
              <button className="hsl-secondary-btn">
                View all payments <ArrowRight size={14} />
              </button>
            </div>

            <div className="hsl-table-responsive">
              <table className="hsl-table">
                <thead>
                  <tr>
                    <th>PAYMENT / RECEIPT</th>
                    <th>CUSTOMER</th>
                    <th>LOAN</th>
                    <th>AMOUNT (LKR)</th>
                    <th>RECORDED</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map((row) => (
                    <tr key={row.paymentId}>
                      <td>
                        <div className="hsl-pay-id">{row.paymentId}</div>
                        <div className="hsl-rcp-id">{row.receiptId}</div>
                      </td>
                      <td className="hsl-customer-cell">{row.customer}</td>
                      <td className="hsl-loan-cell">{row.loanId}</td>
                      <td className="hsl-amount-cell">{row.amount}</td>
                      <td className="hsl-date-cell">{row.recordedAt}</td>
                      <td>
                        <span className="hsl-status-badge">{row.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;