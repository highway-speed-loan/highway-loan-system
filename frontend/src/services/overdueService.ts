import {
  readOverdueStore,
  writeOverdueStore,
  type LogContactPayload,
  type OverdueAccount,
  type OverdueAlertLog,
  type OverdueOverviewData,
  type RecoveryContact,
  type UpdateRecoveryStatusPayload,
} from '../data/overdueData';
import { apiGetJson, apiSendJson, isBackendConfigured } from './apiClient';

/**
 * Fetches Admin Overdue Accounts (A17) & Debt Recovery (A18) overview from
 * `GET /api/admin/overdue` when `VITE_API_BASE_URL` is configured,
 * or falls back to the local persisted store.
 */
export async function fetchOverdueOverview(
  signal?: AbortSignal,
): Promise<{ data: OverdueOverviewData; source: 'api' | 'fallback' }> {
  if (isBackendConfigured()) {
    const data = await apiGetJson<OverdueOverviewData>('/admin/overdue', undefined, signal);
    return { data, source: 'api' };
  }

  return {
    data: readOverdueStore(),
    source: 'fallback',
  };
}

/**
 * Escalates an overdue loan account into the Debt Recovery queue
 * (`POST /api/admin/overdue/:loanId/escalate`).
 */
export async function escalateToRecovery(
  loanId: string,
): Promise<{ account: OverdueAccount; data: OverdueOverviewData }> {
  if (isBackendConfigured()) {
    return apiSendJson<{ account: OverdueAccount; data: OverdueOverviewData }>(
      'POST',
      `/admin/overdue/${encodeURIComponent(loanId)}/escalate`,
    );
  }

  const current = readOverdueStore();
  const target = current.accounts.find((a) => a.loanId === loanId);
  if (!target) {
    throw new Error(`Overdue loan ${loanId} not found.`);
  }

  const timestamp = '21 Oct 2026 · 16:40';
  const updatedAccount: OverdueAccount = {
    ...target,
    inRecoveryQueue: true,
    escalationStage: 'In Recovery',
    recoveryStatus: target.recoveryStatus === 'Resolved' ? 'Active Recovery' : target.recoveryStatus,
    assignedOfficer: 'K. D. S. Perera (Recovery)',
    day5SmsSentAt: target.day5SmsSentAt || timestamp,
  };

  const newAlerts: OverdueAlertLog[] = target.day5SmsSentAt
    ? []
    : [
        {
          alertId: `ALT-${Date.now()}-O`,
          loanId: target.loanId,
          customerId: target.customerId,
          customerName: target.customerName,
          type: 'Day 5 Owner SMS',
          recipient: 'Company Owner (Mr. Suresh Virajitha)',
          sentAt: timestamp,
          status: 'Sent',
        },
        {
          alertId: `ALT-${Date.now()}-C`,
          loanId: target.loanId,
          customerId: target.customerId,
          customerName: target.customerName,
          type: 'Day 5 Customer SMS',
          recipient: target.mobile,
          sentAt: timestamp,
          status: 'Sent',
        },
      ];

  const next: OverdueOverviewData = {
    ...current,
    accounts: current.accounts.map((a) => (a.loanId === loanId ? updatedAccount : a)),
    alerts: [...newAlerts, ...current.alerts],
  };

  writeOverdueStore(next);
  return { account: updatedAccount, data: next };
}

/**
 * Logs a contact / recovery follow-up action for an overdue loan
 * (`POST /api/admin/recovery/:loanId/contacts`).
 */
export async function logRecoveryContact(
  payload: LogContactPayload,
): Promise<{ contact: RecoveryContact; data: OverdueOverviewData }> {
  if (isBackendConfigured()) {
    return apiSendJson<{ contact: RecoveryContact; data: OverdueOverviewData }>(
      'POST',
      `/admin/recovery/${encodeURIComponent(payload.loanId)}/contacts`,
      payload,
    );
  }

  const current = readOverdueStore();
  const target = current.accounts.find((a) => a.loanId === payload.loanId);
  if (!target) {
    throw new Error(`Account ${payload.loanId} not found.`);
  }

  const contact: RecoveryContact = {
    contactId: `CNT-${String(Date.now()).slice(-6)}`,
    loanId: payload.loanId,
    customerId: target.customerId,
    officerName: 'K. D. S. Perera',
    contactDate: '21 Oct 2026 · 16:45',
    channel: payload.channel,
    outcome: payload.outcome,
    promisedAmount: payload.promisedAmount,
    nextFollowUpDate: payload.nextFollowUpDate,
    notes: payload.notes.trim(),
  };

  const nextStatus =
    payload.outcome === 'Promise to Pay'
      ? 'Promise to Pay'
      : payload.outcome === 'Escalated to Owner'
        ? 'Escalated to Owner'
        : target.recoveryStatus;

  const next: OverdueOverviewData = {
    ...current,
    accounts: current.accounts.map((a) =>
      a.loanId === payload.loanId
        ? {
            ...a,
            recoveryStatus: nextStatus,
            nextFollowUpDate: payload.nextFollowUpDate || a.nextFollowUpDate,
          }
        : a,
    ),
    contacts: [contact, ...current.contacts],
  };

  writeOverdueStore(next);
  return { contact, data: next };
}

/**
 * Updates recovery case status & next follow-up date
 * (`PATCH /api/admin/recovery/:loanId/status`).
 */
export async function updateRecoveryCaseStatus(
  payload: UpdateRecoveryStatusPayload,
): Promise<{ data: OverdueOverviewData }> {
  if (isBackendConfigured()) {
    return apiSendJson<{ data: OverdueOverviewData }>(
      'PATCH',
      `/admin/recovery/${encodeURIComponent(payload.loanId)}/status`,
      payload,
    );
  }

  const current = readOverdueStore();
  const next: OverdueOverviewData = {
    ...current,
    accounts: current.accounts.map((a) =>
      a.loanId === payload.loanId
        ? {
            ...a,
            recoveryStatus: payload.status,
            nextFollowUpDate: payload.nextFollowUpDate ?? a.nextFollowUpDate,
          }
        : a,
    ),
  };

  writeOverdueStore(next);
  return { data: next };
}
