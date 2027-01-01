import { INITIAL_CUSTOMERS } from './customersData';
import { INITIAL_PAYMENTS } from './paymentsData';

export interface DailyCollectionPoint {
  day: string;
  amount: number;
  isToday?: boolean;
}

export interface DashboardPaymentItem {
  paymentId: string;
  receiptId: string;
  customerId: string;
  customerName: string;
  loanId: string;
  amount: number;
  recordedAt: string;
  status: 'Recorded' | 'Pending Sync';
}

export interface CollectionPosition {
  periodLabel: string;
  scheduledToDate: number;
  collectedToDate: number;
  collectionRate: number;
}

export interface DashboardSummary {
  referenceDateLabel: string;
  outstandingBalance: number;
  activeLoansCount: number;
  collectedToday: number;
  paymentsTodayCount: number;
  pendingApprovalsCount: number;
  overdueInstallmentsAmount: number;
  overdueAccountsCount: number;
  dailyCollectionsRangeLabel: string;
  dailyCollections: DailyCollectionPoint[];
  collectionPosition: CollectionPosition;
  recentPayments: DashboardPaymentItem[];
}

export type ReportType = 'collections' | 'disbursed' | 'defaults';
export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type ExportFormat = 'pdf' | 'xlsx';

export interface ReportKpi {
  label: string;
  value: string;
  subtext: string;
  tone: 'red' | 'green' | 'amber' | 'neutral';
}

export interface ReportChartPoint {
  label: string;
  primaryValue: number;
  secondaryValue?: number;
  highlight?: boolean;
}

export interface ReportRow {
  id: string;
  reference: string;
  subReference: string;
  customerId: string;
  customerName: string;
  dateLabel: string;
  metricPrimary: string;
  metricSecondary: string;
  status: 'Current' | 'Overdue' | 'Settled' | 'Recorded' | 'Day 4 Reminder' | 'Day 5 Escalated';
  linkTo?: string;
}

export interface FinancialReportData {
  type: ReportType;
  period: ReportPeriod;
  referenceDate: string;
  periodDisplayLabel: string;
  generatedAt: string;
  kpis: ReportKpi[];
  chartTitle: string;
  chartSubtitle: string;
  primarySeriesLabel: string;
  secondarySeriesLabel?: string;
  chartData: ReportChartPoint[];
  tableTitle: string;
  tableSubtitle: string;
  columns: {
    reference: string;
    customer: string;
    date: string;
    primary: string;
    secondary: string;
    status: string;
  };
  rows: ReportRow[];
  summaryFooter: string;
}

interface StoredLoan {
  id: string;
  customer: string;
  principal: number;
  term: number;
  total: number;
  balance: number;
  status: 'Current' | 'Overdue' | 'Settled';
}

interface StoredRequest {
  id: string;
  state: 'pending' | 'approved' | 'returned';
}

interface StoredLoanDemo {
  loans?: StoredLoan[];
  requests?: StoredRequest[];
}

const DEFAULT_LOANS: StoredLoan[] = [
  { id: 'LN-1048', customer: 'Nimal Perera', principal: 60000, term: 2, total: 72000, balance: 48000, status: 'Current' },
  { id: 'LN-1047', customer: 'Kumari Jayasinghe', principal: 45000, term: 1, total: 49500, balance: 24750, status: 'Overdue' },
  { id: 'LN-1046', customer: 'Mohamed Rizwan', principal: 90000, term: 3, total: 117000, balance: 94900, status: 'Overdue' },
  { id: 'LN-1045', customer: 'Sanduni Silva', principal: 30000, term: 1, total: 33000, balance: 11000, status: 'Current' },
  { id: 'LN-1044', customer: 'Sunil Fernando', principal: 50000, term: 2, total: 60000, balance: 39000, status: 'Current' },
  { id: 'LN-1043', customer: 'Nimal Perera', principal: 20000, term: 1, total: 22000, balance: 0, status: 'Settled' },
];

const LOAN_DISBURSAL_DATES: Record<string, string> = {
  'LN-1048': '01 Oct 2026',
  'LN-1047': '26 Sep 2026',
  'LN-1046': '29 Sep 2026',
  'LN-1045': '01 Oct 2026',
  'LN-1044': '03 Oct 2026',
  'LN-1043': '31 Aug 2026',
};

const OVERDUE_DETAILS: Record<
  string,
  { missedDays: number; shortfall: number; escalation: 'Day 4 Reminder' | 'Day 5 Escalated'; lastPaid: string }
> = {
  'LN-1047': {
    missedDays: 4,
    shortfall: 6600,
    escalation: 'Day 4 Reminder',
    lastPaid: '17 Oct 2026',
  },
  'LN-1046': {
    missedDays: 5,
    shortfall: 6850,
    escalation: 'Day 5 Escalated',
    lastPaid: '16 Oct 2026',
  },
};

function readLoanStore(): { loans: StoredLoan[]; pendingCount: number } {
  try {
    const raw = localStorage.getItem('highway-loan-demo');
    if (!raw) {
      return { loans: DEFAULT_LOANS, pendingCount: 2 };
    }
    const parsed = JSON.parse(raw) as StoredLoanDemo;
    const loans = Array.isArray(parsed.loans) && parsed.loans.length > 0 ? parsed.loans : DEFAULT_LOANS;
    const pendingCount = Array.isArray(parsed.requests)
      ? parsed.requests.filter((r) => r.state === 'pending').length
      : 2;
    return { loans, pendingCount };
  } catch {
    return { loans: DEFAULT_LOANS, pendingCount: 2 };
  }
}

export function formatLkr(amount: number, decimals = 0): string {
  return `LKR ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function findCustomerIdByName(name: string): string {
  const match = INITIAL_CUSTOMERS.find((c) => c.name === name);
  return match?.id ?? 'CUS-001';
}

export function buildFallbackDashboardSummary(): DashboardSummary {
  const { loans, pendingCount } = readLoanStore();
  const activeLoans = loans.filter((loan) => loan.status !== 'Settled');
  const overdueLoans = loans.filter((loan) => loan.status === 'Overdue');

  const outstandingBalance = activeLoans.reduce((sum, loan) => sum + loan.balance, 0);
  const collectedToday = INITIAL_PAYMENTS.reduce((sum, p) => sum + p.numericAmount, 0);
  const overdueInstallmentsAmount = overdueLoans.reduce(
    (sum, loan) => sum + (OVERDUE_DETAILS[loan.id]?.shortfall ?? 0),
    0,
  );

  const scheduledToDate = 127300;
  const collectedToDate = 113850;
  const collectionRate = Number(((collectedToDate / scheduledToDate) * 100).toFixed(1));

  return {
    referenceDateLabel: '21 Oct 2026',
    outstandingBalance,
    activeLoansCount: activeLoans.length,
    collectedToday,
    paymentsTodayCount: INITIAL_PAYMENTS.length,
    pendingApprovalsCount: pendingCount,
    overdueInstallmentsAmount,
    overdueAccountsCount: overdueLoans.length,
    dailyCollectionsRangeLabel: '15–21 October 2026 · LKR',
    dailyCollections: [
      { day: '15 Oct', amount: 6250 },
      { day: '16 Oct', amount: 6250 },
      { day: '17 Oct', amount: 4600 },
      { day: '18 Oct', amount: 3300 },
      { day: '19 Oct', amount: 3300 },
      { day: '20 Oct', amount: 3300 },
      { day: '21 Oct', amount: collectedToday, isToday: true },
    ],
    collectionPosition: {
      periodLabel: '01–21 October 2026',
      scheduledToDate,
      collectedToDate,
      collectionRate,
    },
    recentPayments: INITIAL_PAYMENTS.map((p) => ({
      paymentId: p.paymentId,
      receiptId: p.receiptId,
      customerId: p.customerId,
      customerName: p.customerName,
      loanId: p.loanId,
      amount: p.numericAmount,
      recordedAt: `21 Oct · ${p.time}`,
      status: 'Recorded',
    })),
  };
}

function getPeriodMeta(period: ReportPeriod, dateStr: string): {
  label: string;
  isEmptyDemoDate: boolean;
} {
  const parsed = new Date(`${dateStr}T00:00:00`);
  const valid = !Number.isNaN(parsed.getTime());
  const year = valid ? parsed.getFullYear() : 2026;
  const month = valid ? parsed.getMonth() : 9; // October = 9
  const isEmptyDemoDate = year > 2026 || (year === 2026 && month > 9);

  const formattedDay = valid
    ? parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '21 Oct 2026';

  if (period === 'daily') {
    return { label: `${formattedDay} (Daily)`, isEmptyDemoDate };
  }
  if (period === 'weekly') {
    return { label: `Week ending ${formattedDay}`, isEmptyDemoDate };
  }
  if (period === 'monthly') {
    const monthLabel = valid
      ? parsed.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
      : 'October 2026';
    return { label: `${monthLabel} (Monthly)`, isEmptyDemoDate };
  }
  return { label: `Financial Year ${year}`, isEmptyDemoDate };
}

export function buildFallbackFinancialReport(
  type: ReportType,
  period: ReportPeriod,
  date: string,
): FinancialReportData {
  const { loans } = readLoanStore();
  const { label: periodDisplayLabel, isEmptyDemoDate } = getPeriodMeta(period, date);
  const generatedAt = '21 Oct 2026 · 16:35';

  if (isEmptyDemoDate) {
    return {
      type,
      period,
      referenceDate: date,
      periodDisplayLabel,
      generatedAt,
      kpis: [
        { label: 'Total amount', value: 'LKR 0', subtext: 'No recorded activity', tone: 'neutral' },
        { label: 'Transactions', value: '0', subtext: 'Selected period', tone: 'neutral' },
        { label: 'Scheduled / Expected', value: 'LKR 0', subtext: 'No due schedule', tone: 'neutral' },
        { label: 'Performance rate', value: '0.0%', subtext: 'Awaiting entries', tone: 'neutral' },
      ],
      chartTitle: 'Period breakdown',
      chartSubtitle: `${periodDisplayLabel} · LKR`,
      primarySeriesLabel: 'Recorded (LKR)',
      chartData: [],
      tableTitle: 'Detailed records',
      tableSubtitle: 'No transactions exist for the selected period.',
      columns: {
        reference: 'Reference',
        customer: 'Customer',
        date: 'Date',
        primary: 'Amount (LKR)',
        secondary: 'Detail',
        status: 'Status',
      },
      rows: [],
      summaryFooter: `0 records found for ${periodDisplayLabel}`,
    };
  }

  if (type === 'collections') {
    const todaySum = INITIAL_PAYMENTS.reduce((s, p) => s + p.numericAmount, 0);

    const periodConfig: Record<
      ReportPeriod,
      {
        collected: number;
        scheduled: number;
        count: number;
        chartSubtitle: string;
        chartData: ReportChartPoint[];
      }
    > = {
      daily: {
        collected: todaySum,
        scheduled: 6250,
        count: INITIAL_PAYMENTS.length,
        chartSubtitle: 'Hourly collections · 21 Oct 2026 · LKR',
        chartData: [
          { label: '09:00', primaryValue: 0, secondaryValue: 1200 },
          { label: '11:00', primaryValue: 0, secondaryValue: 1500 },
          { label: '13:00', primaryValue: 0, secondaryValue: 1250 },
          { label: '15:00', primaryValue: 2300, secondaryValue: 1300, highlight: true },
          { label: '16:00', primaryValue: 1000, secondaryValue: 1000, highlight: true },
        ],
      },
      weekly: {
        collected: 30300,
        scheduled: 43750,
        count: 25,
        chartSubtitle: '15–21 October 2026 · Collected vs Scheduled (LKR)',
        chartData: [
          { label: '15 Oct', primaryValue: 6250, secondaryValue: 6250 },
          { label: '16 Oct', primaryValue: 6250, secondaryValue: 6250 },
          { label: '17 Oct', primaryValue: 4600, secondaryValue: 6250 },
          { label: '18 Oct', primaryValue: 3300, secondaryValue: 6250 },
          { label: '19 Oct', primaryValue: 3300, secondaryValue: 6250 },
          { label: '20 Oct', primaryValue: 3300, secondaryValue: 6250 },
          { label: '21 Oct', primaryValue: todaySum, secondaryValue: 6250, highlight: true },
        ],
      },
      monthly: {
        collected: 113850,
        scheduled: 127300,
        count: 96,
        chartSubtitle: 'October 2026 weekly totals · Collected vs Scheduled (LKR)',
        chartData: [
          { label: 'Week 1', primaryValue: 41800, secondaryValue: 42500 },
          { label: 'Week 2', primaryValue: 41750, secondaryValue: 41050 },
          { label: 'Week 3', primaryValue: 30300, secondaryValue: 43750, highlight: true },
        ],
      },
      yearly: {
        collected: 648400,
        scheduled: 712000,
        count: 542,
        chartSubtitle: '2026 monthly collections · LKR',
        chartData: [
          { label: 'May', primaryValue: 82000, secondaryValue: 88000 },
          { label: 'Jun', primaryValue: 96400, secondaryValue: 102000 },
          { label: 'Jul', primaryValue: 108500, secondaryValue: 115000 },
          { label: 'Aug', primaryValue: 119200, secondaryValue: 132000 },
          { label: 'Sep', primaryValue: 128450, secondaryValue: 147700 },
          { label: 'Oct', primaryValue: 113850, secondaryValue: 127300, highlight: true },
        ],
      },
    };

    const cfg = periodConfig[period];
    const rate = ((cfg.collected / cfg.scheduled) * 100).toFixed(1);
    const shortfall = Math.max(0, cfg.scheduled - cfg.collected);

    const rows: ReportRow[] = [
      ...INITIAL_PAYMENTS.map((p) => ({
        id: p.paymentId,
        reference: p.paymentId,
        subReference: `${p.receiptId} · ${p.loanId}`,
        customerId: p.customerId,
        customerName: p.customerName,
        dateLabel: `${p.date} · ${p.time}`,
        metricPrimary: formatLkr(p.numericAmount, 2),
        metricSecondary: `${p.method} · ${p.collectedBy}`,
        status: 'Recorded' as const,
        linkTo: `/admin/payments/receipts?receipt=${p.receiptId}`,
      })),
      ...(period !== 'daily'
        ? [
            {
              id: 'PAY-1020-04',
              reference: 'PAY-1020-04',
              subReference: 'RCP-1020-04 · LN-1047',
              customerId: 'CUS-002',
              customerName: 'Kumari Jayasinghe',
              dateLabel: '20 Oct 2026 · 14:30',
              metricPrimary: formatLkr(1500, 2),
              metricSecondary: 'Cash · Ayesha de Silva',
              status: 'Recorded' as const,
              linkTo: '/admin/customers/CUS-002',
            },
            {
              id: 'PAY-1020-01',
              reference: 'PAY-1020-01',
              subReference: 'RCP-1020-01 · LN-1048',
              customerId: 'CUS-001',
              customerName: 'Nimal Perera',
              dateLabel: '20 Oct 2026 · 10:15',
              metricPrimary: formatLkr(1200, 2),
              metricSecondary: 'Cash · Ayesha de Silva',
              status: 'Recorded' as const,
              linkTo: '/admin/customers/CUS-001',
            },
            {
              id: 'PAY-1019-01',
              reference: 'PAY-1019-01',
              subReference: 'RCP-1019-01 · LN-1048',
              customerId: 'CUS-001',
              customerName: 'Nimal Perera',
              dateLabel: '19 Oct 2026 · 09:50',
              metricPrimary: formatLkr(1200, 2),
              metricSecondary: 'Cash · Ayesha de Silva',
              status: 'Recorded' as const,
              linkTo: '/admin/customers/CUS-001',
            },
          ]
        : []),
    ];

    return {
      type,
      period,
      referenceDate: date,
      periodDisplayLabel,
      generatedAt,
      kpis: [
        {
          label: 'Total collected',
          value: formatLkr(cfg.collected),
          subtext: `${cfg.count} recorded repayments`,
          tone: 'green',
        },
        {
          label: 'Scheduled due',
          value: formatLkr(cfg.scheduled),
          subtext: 'Daily installment target',
          tone: 'neutral',
        },
        {
          label: 'Collection rate',
          value: `${rate}%`,
          subtext: 'Collected vs. scheduled',
          tone: Number(rate) >= 85 ? 'green' : 'amber',
        },
        {
          label: 'Collection shortfall',
          value: formatLkr(shortfall),
          subtext: 'Uncollected installments',
          tone: shortfall > 0 ? 'red' : 'green',
        },
      ],
      chartTitle: 'Collections performance',
      chartSubtitle: cfg.chartSubtitle,
      primarySeriesLabel: 'Collected',
      secondarySeriesLabel: 'Scheduled',
      chartData: cfg.chartData,
      tableTitle: 'Collection ledger',
      tableSubtitle: `Verified staff collections for ${periodDisplayLabel}`,
      columns: {
        reference: 'Payment / Receipt',
        customer: 'Customer',
        date: 'Collected on',
        primary: 'Amount (LKR)',
        secondary: 'Method & Collector',
        status: 'Status',
      },
      rows,
      summaryFooter: `Showing ${rows.length} representative entries · Period total ${formatLkr(cfg.collected)} across ${cfg.count} payments`,
    };
  }

  if (type === 'disbursed') {
    const totalPrincipal = loans.reduce((sum, l) => sum + l.principal, 0);
    const totalRepayable = loans.reduce((sum, l) => sum + l.total, 0);
    const totalInterest = totalRepayable - totalPrincipal;
    const avgTerm = (loans.reduce((sum, l) => sum + l.term, 0) / loans.length).toFixed(1);

    const chartByPeriod: Record<ReportPeriod, { subtitle: string; points: ReportChartPoint[] }> = {
      daily: {
        subtitle: '21 Oct 2026 disbursals · LKR',
        points: [
          { label: 'Approved', primaryValue: 50000 },
          { label: 'Disbursed', primaryValue: 0, highlight: true },
        ],
      },
      weekly: {
        subtitle: '15–21 October 2026 · Disbursed principal (LKR)',
        points: [
          { label: '15 Oct', primaryValue: 0 },
          { label: '16 Oct', primaryValue: 30000 },
          { label: '17 Oct', primaryValue: 0 },
          { label: '18 Oct', primaryValue: 50000 },
          { label: '19 Oct', primaryValue: 0 },
          { label: '20 Oct', primaryValue: 60000 },
          { label: '21 Oct', primaryValue: 0, highlight: true },
        ],
      },
      monthly: {
        subtitle: 'October 2026 principal vs total repayable (LKR)',
        points: [
          { label: 'LN-1048', primaryValue: 60000, secondaryValue: 72000 },
          { label: 'LN-1047', primaryValue: 45000, secondaryValue: 49500 },
          { label: 'LN-1046', primaryValue: 90000, secondaryValue: 117000, highlight: true },
          { label: 'LN-1045', primaryValue: 30000, secondaryValue: 33000 },
          { label: 'LN-1044', primaryValue: 50000, secondaryValue: 60000 },
        ],
      },
      yearly: {
        subtitle: '2026 monthly principal disbursed (LKR)',
        points: [
          { label: 'Jun', primaryValue: 95000 },
          { label: 'Jul', primaryValue: 120000 },
          { label: 'Aug', primaryValue: 110000 },
          { label: 'Sep', primaryValue: 135000 },
          { label: 'Oct', primaryValue: 140000, highlight: true },
        ],
      },
    };

    const rows: ReportRow[] = loans.map((loan) => {
      const customerId = findCustomerIdByName(loan.customer);
      return {
        id: loan.id,
        reference: loan.id,
        subReference: `${loan.term} ${loan.term === 1 ? 'month' : 'months'} · 10% flat/mo`,
        customerId,
        customerName: loan.customer,
        dateLabel: LOAN_DISBURSAL_DATES[loan.id] ?? '01 Oct 2026',
        metricPrimary: formatLkr(loan.principal, 2),
        metricSecondary: `Total ${formatLkr(loan.total)} · Bal ${formatLkr(loan.balance)}`,
        status: loan.status,
        linkTo: `/admin/customers/${customerId}`,
      };
    });

    return {
      type,
      period,
      referenceDate: date,
      periodDisplayLabel,
      generatedAt,
      kpis: [
        {
          label: 'Principal disbursed',
          value: formatLkr(totalPrincipal),
          subtext: `${loans.length} loans in register`,
          tone: 'red',
        },
        {
          label: 'Expected interest (10%/mo)',
          value: formatLkr(totalInterest),
          subtext: 'Flat monthly interest',
          tone: 'green',
        },
        {
          label: 'Total repayable',
          value: formatLkr(totalRepayable),
          subtext: 'Principal + flat interest',
          tone: 'neutral',
        },
        {
          label: 'Average loan term',
          value: `${avgTerm} mo`,
          subtext: 'Allowed range: 1–5 months',
          tone: 'neutral',
        },
      ],
      chartTitle: 'Loan disbursals overview',
      chartSubtitle: chartByPeriod[period].subtitle,
      primarySeriesLabel: 'Principal',
      secondarySeriesLabel: period === 'monthly' ? 'Total repayable' : undefined,
      chartData: chartByPeriod[period].points,
      tableTitle: 'Disbursed loans register',
      tableSubtitle: `Loan origination breakdown for ${periodDisplayLabel}`,
      columns: {
        reference: 'Loan / Terms',
        customer: 'Customer',
        date: 'Disbursed on',
        primary: 'Principal (LKR)',
        secondary: 'Repayable & Balance',
        status: 'Status',
      },
      rows,
      summaryFooter: `${loans.length} disbursed loans · Total principal ${formatLkr(totalPrincipal)} · Total repayable ${formatLkr(totalRepayable)}`,
    };
  }

  // Defaults & Overdue report
  const overdueLoans = loans.filter((l) => l.status === 'Overdue');
  const totalAtRiskBalance = overdueLoans.reduce((sum, l) => sum + l.balance, 0);
  const totalShortfall = overdueLoans.reduce(
    (sum, l) => sum + (OVERDUE_DETAILS[l.id]?.shortfall ?? 0),
    0,
  );
  const escalatedCount = overdueLoans.filter(
    (l) => (OVERDUE_DETAILS[l.id]?.missedDays ?? 0) >= 5,
  ).length;
  const totalActiveBalance = loans
    .filter((l) => l.status !== 'Settled')
    .reduce((sum, l) => sum + l.balance, 0);
  const parRatio = totalActiveBalance > 0
    ? ((totalAtRiskBalance / totalActiveBalance) * 100).toFixed(1)
    : '0.0';

  const rows: ReportRow[] = overdueLoans.map((loan) => {
    const customerId = findCustomerIdByName(loan.customer);
    const meta = OVERDUE_DETAILS[loan.id] ?? {
      missedDays: 4,
      shortfall: 4500,
      escalation: 'Day 4 Reminder' as const,
      lastPaid: '17 Oct 2026',
    };
    return {
      id: loan.id,
      reference: loan.id,
      subReference: `${meta.missedDays} consecutive missed days`,
      customerId,
      customerName: loan.customer,
      dateLabel: `Last paid ${meta.lastPaid}`,
      metricPrimary: formatLkr(meta.shortfall, 2),
      metricSecondary: `Balance ${formatLkr(loan.balance)}`,
      status: meta.escalation,
      linkTo: `/admin/customers/${customerId}`,
    };
  });

  return {
    type,
    period,
    referenceDate: date,
    periodDisplayLabel,
    generatedAt,
    kpis: [
      {
        label: 'Overdue shortfall',
        value: formatLkr(totalShortfall),
        subtext: `${overdueLoans.length} accounts in arrears`,
        tone: 'red',
      },
      {
        label: 'Portfolio at risk',
        value: formatLkr(totalAtRiskBalance),
        subtext: `${parRatio}% of active balance`,
        tone: 'amber',
      },
      {
        label: 'Day 5 escalations',
        value: String(escalatedCount),
        subtext: 'SMS alert + recovery handoff',
        tone: 'red',
      },
      {
        label: 'Day 4 reminders',
        value: String(Math.max(0, overdueLoans.length - escalatedCount)),
        subtext: 'Email reminder triggered',
        tone: 'amber',
      },
    ],
    chartTitle: 'Overdue shortfall by account',
    chartSubtitle: `${periodDisplayLabel} · Missed installment shortfall vs balance exposure`,
    primarySeriesLabel: 'Overdue shortfall',
    chartData: overdueLoans.map((loan) => ({
      label: `${loan.id} (${OVERDUE_DETAILS[loan.id]?.missedDays ?? 4}d)`,
      primaryValue: OVERDUE_DETAILS[loan.id]?.shortfall ?? 0,
      highlight: (OVERDUE_DETAILS[loan.id]?.missedDays ?? 0) >= 5,
    })),
    tableTitle: 'Overdue & default accounts',
    tableSubtitle: 'Accounts reaching Day 4 email reminder or Day 5 debt recovery escalation',
    columns: {
      reference: 'Loan / Missed Days',
      customer: 'Customer',
      date: 'Last payment',
      primary: 'Shortfall (LKR)',
      secondary: 'Remaining Balance',
      status: 'Escalation Stage',
    },
    rows,
    summaryFooter: `${overdueLoans.length} overdue accounts · Total shortfall ${formatLkr(totalShortfall)} · At-risk balance ${formatLkr(totalAtRiskBalance)}`,
  };
}
