export type EscalationStage =
  | 'Day 4 Reminder'
  | 'Day 5 Escalated'
  | 'In Recovery';

export type RecoveryStatus =
  | 'Active Recovery'
  | 'Promise to Pay'
  | 'Escalated to Owner'
  | 'Resolved';

export type ContactChannel = 'Phone Call' | 'Field Visit' | 'SMS' | 'Email';

export type ContactOutcome =
  | 'Promise to Pay'
  | 'No Answer'
  | 'Partial Payment Arranged'
  | 'Unable to Pay'
  | 'Escalated to Owner';

export interface RecoveryContact {
  contactId: string;
  loanId: string;
  customerId: string;
  officerName: string;
  contactDate: string;
  channel: ContactChannel;
  outcome: ContactOutcome;
  promisedAmount?: number;
  nextFollowUpDate?: string;
  notes: string;
}

export interface OverdueAlertLog {
  alertId: string;
  loanId: string;
  customerId: string;
  customerName: string;
  type: 'Day 4 Email Reminder' | 'Day 5 Customer SMS' | 'Day 5 Owner SMS';
  recipient: string;
  sentAt: string;
  status: 'Sent' | 'Queued';
}

export interface OverdueAccount {
  loanId: string;
  customerId: string;
  customerName: string;
  nic: string;
  mobile: string;
  email: string;
  address: string;
  missedDays: number;
  dailyInstallment: number;
  shortfallAmount: number;
  remainingBalance: number;
  lastPaymentDate: string;
  escalationStage: EscalationStage;
  day4EmailSentAt?: string;
  day5SmsSentAt?: string;
  assignedOfficer: string;
  recoveryStatus: RecoveryStatus;
  nextFollowUpDate: string;
  inRecoveryQueue: boolean;
}

export interface OverdueOverviewData {
  referenceDateLabel: string;
  accounts: OverdueAccount[];
  alerts: OverdueAlertLog[];
  contacts: RecoveryContact[];
}

export interface LogContactPayload {
  loanId: string;
  channel: ContactChannel;
  outcome: ContactOutcome;
  promisedAmount?: number;
  nextFollowUpDate?: string;
  notes: string;
}

export interface UpdateRecoveryStatusPayload {
  loanId: string;
  status: RecoveryStatus;
  nextFollowUpDate?: string;
}

const STORAGE_KEY = 'highway-overdue-demo';

const SEED_DATA: OverdueOverviewData = {
  referenceDateLabel: '21 Oct 2026',
  accounts: [
    {
      loanId: 'LN-1046',
      customerId: 'CUS-003',
      customerName: 'Mohamed Rizwan',
      nic: '198823456789',
      mobile: '077 456 7890',
      email: 'm.rizwan@gmail.com',
      address: '45, Station Road, Dehiwala, Colombo',
      missedDays: 5,
      dailyInstallment: 1370,
      shortfallAmount: 6850,
      remainingBalance: 94900,
      lastPaymentDate: '16 Oct 2026',
      escalationStage: 'In Recovery',
      day4EmailSentAt: '20 Oct 2026 · 08:30',
      day5SmsSentAt: '21 Oct 2026 · 08:30',
      assignedOfficer: 'K. D. S. Perera (Recovery)',
      recoveryStatus: 'Active Recovery',
      nextFollowUpDate: '2026-10-22',
      inRecoveryQueue: true,
    },
    {
      loanId: 'LN-1047',
      customerId: 'CUS-002',
      customerName: 'Kumari Jayasinghe',
      nic: '199062345679',
      mobile: '071 345 6789',
      email: 'kumari.j@gmail.com',
      address: '112, High Level Road, Nugegoda, Colombo',
      missedDays: 4,
      dailyInstallment: 1650,
      shortfallAmount: 6600,
      remainingBalance: 24750,
      lastPaymentDate: '17 Oct 2026',
      escalationStage: 'Day 4 Reminder',
      day4EmailSentAt: '21 Oct 2026 · 08:30',
      assignedOfficer: 'Ayesha de Silva (Field)',
      recoveryStatus: 'Promise to Pay',
      nextFollowUpDate: '2026-10-22',
      inRecoveryQueue: false,
    },
  ],
  alerts: [
    {
      alertId: 'ALT-1021-03',
      loanId: 'LN-1046',
      customerId: 'CUS-003',
      customerName: 'Mohamed Rizwan',
      type: 'Day 5 Owner SMS',
      recipient: 'Company Owner (Mr. Suresh Virajitha)',
      sentAt: '21 Oct 2026 · 08:30',
      status: 'Sent',
    },
    {
      alertId: 'ALT-1021-02',
      loanId: 'LN-1046',
      customerId: 'CUS-003',
      customerName: 'Mohamed Rizwan',
      type: 'Day 5 Customer SMS',
      recipient: '077 456 7890',
      sentAt: '21 Oct 2026 · 08:30',
      status: 'Sent',
    },
    {
      alertId: 'ALT-1021-01',
      loanId: 'LN-1047',
      customerId: 'CUS-002',
      customerName: 'Kumari Jayasinghe',
      type: 'Day 4 Email Reminder',
      recipient: 'kumari.j@gmail.com',
      sentAt: '21 Oct 2026 · 08:30',
      status: 'Sent',
    },
    {
      alertId: 'ALT-1020-01',
      loanId: 'LN-1046',
      customerId: 'CUS-003',
      customerName: 'Mohamed Rizwan',
      type: 'Day 4 Email Reminder',
      recipient: 'm.rizwan@gmail.com',
      sentAt: '20 Oct 2026 · 08:30',
      status: 'Sent',
    },
  ],
  contacts: [
    {
      contactId: 'CNT-1021-02',
      loanId: 'LN-1046',
      customerId: 'CUS-003',
      officerName: 'K. D. S. Perera',
      contactDate: '21 Oct 2026 · 14:15',
      channel: 'Field Visit',
      outcome: 'No Answer',
      nextFollowUpDate: '2026-10-22',
      notes:
        'Visited Dehiwala shop address after Day 5 SMS escalation. Premises closed; left branch contact slip with neighboring shop.',
    },
    {
      contactId: 'CNT-1021-01',
      loanId: 'LN-1047',
      customerId: 'CUS-002',
      officerName: 'Ayesha de Silva',
      contactDate: '21 Oct 2026 · 11:20',
      channel: 'Phone Call',
      outcome: 'Promise to Pay',
      promisedAmount: 3300,
      nextFollowUpDate: '2026-10-22',
      notes:
        'Borrower confirmed receipt of Day 4 email reminder and committed to pay two installments tomorrow morning.',
    },
    {
      contactId: 'CNT-1020-01',
      loanId: 'LN-1046',
      customerId: 'CUS-003',
      officerName: 'Ayesha de Silva',
      contactDate: '20 Oct 2026 · 16:05',
      channel: 'Phone Call',
      outcome: 'Unable to Pay',
      nextFollowUpDate: '2026-10-21',
      notes:
        'Spoke on mobile after Day 4 reminder; requested one more day due to delayed supplier settlement.',
    },
  ],
};

export function readOverdueStore(): OverdueOverviewData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_DATA;
    const parsed = JSON.parse(raw) as Partial<OverdueOverviewData>;
    if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.contacts)) {
      return SEED_DATA;
    }
    return {
      referenceDateLabel: parsed.referenceDateLabel || SEED_DATA.referenceDateLabel,
      accounts: parsed.accounts,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : SEED_DATA.alerts,
      contacts: parsed.contacts,
    };
  } catch {
    return SEED_DATA;
  }
}

export function writeOverdueStore(next: OverdueOverviewData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('overdue-store-updated'));
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return 'Not scheduled';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
