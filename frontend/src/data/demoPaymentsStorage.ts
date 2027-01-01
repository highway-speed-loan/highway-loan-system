import type { PaymentDraft } from '../pages/RecordPayment';

export const DEMO_PAYMENTS_STORAGE_KEY = 'hsl_demo_payments_v1';
export const DEMO_REPRINT_REQUESTS_STORAGE_KEY = 'hsl_demo_reprint_requests_v1';
export const DEMO_PAYMENTS_SCHEMA_VERSION = 1 as const;
export const SAVING_IN_PROGRESS_KEY_PREFIX = 'hsl_m14_saving_status_';
export const LAST_SAVED_TXN_KEY = 'hsl_m15_last_saved_txn_id';

export interface ConfirmedPaymentDraft extends PaymentDraft {
  draftId: string;
  transactionId: string;
  receiptId: string;
}

export interface DemoSavedPayment {
  transactionId: string;
  receiptId?: string;
  draftId: string;
  customerId: string;
  customerName: string;
  loanId: string;
  amount: number;
  formattedAmount: string;
  method: 'Cash' | 'Bank transfer';
  originalBalance: number;
  remainingBalance: number;
  paymentDate: string;
  collectedBy?: string;
  savedAtIso: string;
  isLocalDemoOnly: true;
  syncedToServer: false;
}

export interface DemoPaymentsStoreV1 {
  version: typeof DEMO_PAYMENTS_SCHEMA_VERSION;
  payments: DemoSavedPayment[];
}

export interface DemoReprintRequest {
  requestId: string;
  receiptId: string;
  transactionId: string;
  loanId: string;
  customerId: string;
  requestedAtIso: string;
  status: 'queued_locally';
  isLocalDemoOnly: true;
  syncedToServer: false;
}

export interface DemoReprintRequestsStoreV1 {
  version: typeof DEMO_PAYMENTS_SCHEMA_VERSION;
  requests: DemoReprintRequest[];
}

export type ReprintRequestResult =
  | { status: 'requested'; request: DemoReprintRequest }
  | { status: 'already_requested'; request: DemoReprintRequest }
  | { status: 'storage_error'; code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE' | 'STORAGE_WRITE_FAILED'; message: string };

export type DraftValidationResult =
  | { valid: true; draft: PaymentDraft }
  | { valid: false; reason: string };

export type StorageReadResult =
  | { ok: true; store: DemoPaymentsStoreV1 }
  | { ok: false; code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE'; message: string };

export type IdempotentSaveResult =
  | { status: 'saved'; payment: DemoSavedPayment }
  | { status: 'already_saved'; payment: DemoSavedPayment }
  | { status: 'invalid'; message: string }
  | { status: 'storage_error'; code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE' | 'STORAGE_WRITE_FAILED'; message: string };

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatLkrAmount(value: number): string {
  return roundCurrency(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function generateUniqueToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const timePart = Date.now().toString(36);
  const randPart = Math.random().toString(36).slice(2, 10);
  return `${timePart}-${randPart}`;
}

export function deriveReceiptId(transactionId: string, existingReceiptId?: string): string {
  if (typeof existingReceiptId === 'string' && existingReceiptId.trim().length > 0) {
    return existingReceiptId.trim();
  }
  const suffix = transactionId.replace(/^TXN-DEMO-/i, '').replace(/^TXN-/i, '');
  return `RCP-DEMO-${suffix}`;
}

export function formatSavedPaymentDateTime(paymentDate: string, savedAtIso?: string): string {
  const shortDate = paymentDate.includes('October')
    ? paymentDate.replace('October', 'Oct')
    : paymentDate;

  if (typeof savedAtIso === 'string' && savedAtIso.trim().length > 0) {
    const parsed = new Date(savedAtIso);
    if (!Number.isNaN(parsed.getTime())) {
      const timeStr = parsed.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      return `${shortDate} · ${timeStr}`;
    }
  }

  return shortDate;
}

export function createDraftIdentifiers(): {
  draftId: string;
  transactionId: string;
  receiptId: string;
} {
  const token = generateUniqueToken();
  const shortCode = token.replace(/-/g, '').slice(0, 10).toUpperCase();
  const transactionId = `TXN-DEMO-${shortCode}`;
  return {
    draftId: `DRF-${token}`,
    transactionId,
    receiptId: deriveReceiptId(transactionId),
  };
}

export function ensureDraftIdentifiers(draft: PaymentDraft): ConfirmedPaymentDraft {
  const generated = createDraftIdentifiers();
  const draftId =
    typeof draft.draftId === 'string' && draft.draftId.trim().length > 0
      ? draft.draftId.trim()
      : generated.draftId;
  const transactionId =
    typeof draft.transactionId === 'string' && draft.transactionId.trim().length > 0
      ? draft.transactionId.trim()
      : generated.transactionId;
  const receiptId = deriveReceiptId(transactionId, draft.receiptId);

  return {
    ...draft,
    draftId,
    transactionId,
    receiptId,
  };
}

export function validatePaymentDraft(candidate: unknown): DraftValidationResult {
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, reason: 'No active payment draft was found.' };
  }

  const raw = candidate as Partial<PaymentDraft>;

  if (typeof raw.customerId !== 'string' || !raw.customerId.trim()) {
    return { valid: false, reason: 'Customer ID is missing from the payment draft.' };
  }
  if (typeof raw.customerName !== 'string' || !raw.customerName.trim()) {
    return { valid: false, reason: 'Customer name is missing from the payment draft.' };
  }
  if (typeof raw.loanId !== 'string' || !raw.loanId.trim()) {
    return { valid: false, reason: 'Loan reference ID is missing from the payment draft.' };
  }
  if (raw.method !== 'Cash' && raw.method !== 'Bank transfer') {
    return { valid: false, reason: 'Payment method must be Cash or Bank transfer.' };
  }
  if (typeof raw.date !== 'string' || !raw.date.trim()) {
    return { valid: false, reason: 'Payment date is missing from the draft.' };
  }
  if (typeof raw.currentBalance !== 'number' || !Number.isFinite(raw.currentBalance) || raw.currentBalance <= 0) {
    return { valid: false, reason: 'Original loan balance is invalid.' };
  }
  if (typeof raw.amount !== 'number' || !Number.isFinite(raw.amount) || raw.amount <= 0) {
    return { valid: false, reason: 'Payment amount must be greater than LKR 0.00.' };
  }
  if (roundCurrency(raw.amount) > roundCurrency(raw.currentBalance)) {
    return {
      valid: false,
      reason: `Payment amount exceeds the original balance of LKR ${formatLkrAmount(raw.currentBalance)}.`,
    };
  }

  const expectedRemaining = Math.max(0, roundCurrency(raw.currentBalance - raw.amount));
  if (
    typeof raw.balanceAfter !== 'number' ||
    !Number.isFinite(raw.balanceAfter) ||
    raw.balanceAfter < 0 ||
    Math.abs(roundCurrency(raw.balanceAfter) - expectedRemaining) > 0.01
  ) {
    return { valid: false, reason: 'Calculated remaining balance does not match the payment amount.' };
  }

  return {
    valid: true,
    draft: {
      ...raw,
      customerId: raw.customerId.trim(),
      customerName: raw.customerName.trim(),
      loanId: raw.loanId.trim(),
      currentBalance: roundCurrency(raw.currentBalance),
      amount: roundCurrency(raw.amount),
      rawAmount: typeof raw.rawAmount === 'string' ? raw.rawAmount : formatLkrAmount(raw.amount),
      method: raw.method,
      date: raw.date.trim(),
      balanceAfter: expectedRemaining,
    },
  };
}

function isValidSavedPaymentRecord(item: unknown): item is DemoSavedPayment {
  if (!item || typeof item !== 'object') return false;
  const record = item as Partial<DemoSavedPayment>;
  return (
    typeof record.transactionId === 'string' &&
    record.transactionId.length > 0 &&
    typeof record.draftId === 'string' &&
    record.draftId.length > 0 &&
    typeof record.customerId === 'string' &&
    typeof record.customerName === 'string' &&
    typeof record.loanId === 'string' &&
    typeof record.amount === 'number' &&
    Number.isFinite(record.amount) &&
    (record.method === 'Cash' || record.method === 'Bank transfer') &&
    typeof record.originalBalance === 'number' &&
    Number.isFinite(record.originalBalance) &&
    typeof record.remainingBalance === 'number' &&
    Number.isFinite(record.remainingBalance)
  );
}

export function readDemoPaymentsStore(): StorageReadResult {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(DEMO_PAYMENTS_STORAGE_KEY);
  } catch {
    return {
      ok: false,
      code: 'STORAGE_UNAVAILABLE',
      message: 'Browser local storage is blocked or unavailable on this device.',
    };
  }

  if (raw === null) {
    return {
      ok: true,
      store: {
        version: DEMO_PAYMENTS_SCHEMA_VERSION,
        payments: [],
      },
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<DemoPaymentsStoreV1>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== DEMO_PAYMENTS_SCHEMA_VERSION ||
      !Array.isArray(parsed.payments) ||
      !parsed.payments.every(isValidSavedPaymentRecord)
    ) {
      return {
        ok: false,
        code: 'CORRUPTED_STORAGE',
        message: 'Saved local demo payment data is corrupted or uses an unsupported format.',
      };
    }

    return {
      ok: true,
      store: {
        version: DEMO_PAYMENTS_SCHEMA_VERSION,
        payments: parsed.payments,
      },
    };
  } catch {
    return {
      ok: false,
      code: 'CORRUPTED_STORAGE',
      message: 'Saved local demo payment data could not be parsed.',
    };
  }
}

export function findSavedDemoPayment(
  transactionId?: string,
  draftId?: string,
  receiptId?: string
): { ok: true; payment: DemoSavedPayment | null } | { ok: false; code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE'; message: string } {
  if (!transactionId && !draftId && !receiptId) {
    return { ok: true, payment: null };
  }

  const readResult = readDemoPaymentsStore();
  if (!readResult.ok) {
    return readResult;
  }

  const match =
    readResult.store.payments.find(
      (item) =>
        (transactionId && item.transactionId === transactionId) ||
        (draftId && item.draftId === draftId) ||
        (receiptId && deriveReceiptId(item.transactionId, item.receiptId) === receiptId)
    ) || null;

  return { ok: true, payment: match };
}

export function isDemoTransactionSaved(transactionId?: string, draftId?: string): boolean {
  const result = findSavedDemoPayment(transactionId, draftId);
  return result.ok && result.payment !== null;
}

export function saveDemoPaymentIdempotently(draftInput: ConfirmedPaymentDraft): IdempotentSaveResult {
  const validation = validatePaymentDraft(draftInput);
  if (!validation.valid) {
    return { status: 'invalid', message: validation.reason };
  }

  const confirmed = ensureDraftIdentifiers(validation.draft);
  const readResult = readDemoPaymentsStore();
  if (!readResult.ok) {
    return {
      status: 'storage_error',
      code: readResult.code,
      message: readResult.message,
    };
  }

  // Idempotent guard: never create a duplicate record for the same draft or transaction ID
  const existing = readResult.store.payments.find(
    (item) =>
      item.transactionId === confirmed.transactionId ||
      item.draftId === confirmed.draftId
  );

  if (existing) {
    return {
      status: 'already_saved',
      payment: existing,
    };
  }

  const remainingBalance = Math.max(
    0,
    roundCurrency(confirmed.currentBalance - confirmed.amount)
  );

  const newRecord: DemoSavedPayment = {
    transactionId: confirmed.transactionId,
    receiptId: deriveReceiptId(confirmed.transactionId, confirmed.receiptId),
    draftId: confirmed.draftId,
    customerId: confirmed.customerId,
    customerName: confirmed.customerName,
    loanId: confirmed.loanId,
    amount: confirmed.amount,
    formattedAmount: formatLkrAmount(confirmed.amount),
    method: confirmed.method,
    originalBalance: confirmed.currentBalance,
    remainingBalance,
    paymentDate: confirmed.date,
    savedAtIso: new Date().toISOString(),
    isLocalDemoOnly: true,
    syncedToServer: false,
  };

  const nextStore: DemoPaymentsStoreV1 = {
    version: DEMO_PAYMENTS_SCHEMA_VERSION,
    payments: [newRecord, ...readResult.store.payments],
  };

  try {
    window.localStorage.setItem(DEMO_PAYMENTS_STORAGE_KEY, JSON.stringify(nextStore));
  } catch (err) {
    const isQuotaError =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      status: 'storage_error',
      code: 'STORAGE_WRITE_FAILED',
      message: isQuotaError
        ? 'Local device storage is full. Please free browser storage space and retry.'
        : 'Unable to write the demo payment to local device storage.',
    };
  }

  return {
    status: 'saved',
    payment: newRecord,
  };
}

export function resetCorruptedDemoPaymentsStore(): boolean {
  try {
    const emptyStore: DemoPaymentsStoreV1 = {
      version: DEMO_PAYMENTS_SCHEMA_VERSION,
      payments: [],
    };
    window.localStorage.setItem(DEMO_PAYMENTS_STORAGE_KEY, JSON.stringify(emptyStore));
    return true;
  } catch {
    return false;
  }
}

export function getSavingStatusSessionKey(transactionId: string): string {
  return `${SAVING_IN_PROGRESS_KEY_PREFIX}${transactionId}`;
}

function isValidReprintRequestRecord(item: unknown): item is DemoReprintRequest {
  if (!item || typeof item !== 'object') return false;
  const record = item as Partial<DemoReprintRequest>;
  return (
    typeof record.requestId === 'string' &&
    record.requestId.length > 0 &&
    typeof record.receiptId === 'string' &&
    record.receiptId.length > 0 &&
    typeof record.transactionId === 'string' &&
    record.transactionId.length > 0 &&
    typeof record.loanId === 'string' &&
    typeof record.customerId === 'string' &&
    typeof record.requestedAtIso === 'string' &&
    record.status === 'queued_locally'
  );
}

export function readDemoReprintRequestsStore():
  | { ok: true; store: DemoReprintRequestsStoreV1 }
  | { ok: false; code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE'; message: string } {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(DEMO_REPRINT_REQUESTS_STORAGE_KEY);
  } catch {
    return {
      ok: false,
      code: 'STORAGE_UNAVAILABLE',
      message: 'Browser local storage is blocked or unavailable on this device.',
    };
  }

  if (raw === null) {
    return {
      ok: true,
      store: {
        version: DEMO_PAYMENTS_SCHEMA_VERSION,
        requests: [],
      },
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<DemoReprintRequestsStoreV1>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== DEMO_PAYMENTS_SCHEMA_VERSION ||
      !Array.isArray(parsed.requests) ||
      !parsed.requests.every(isValidReprintRequestRecord)
    ) {
      return {
        ok: false,
        code: 'CORRUPTED_STORAGE',
        message: 'Saved local reprint request data is corrupted.',
      };
    }

    return {
      ok: true,
      store: {
        version: DEMO_PAYMENTS_SCHEMA_VERSION,
        requests: parsed.requests,
      },
    };
  } catch {
    return {
      ok: false,
      code: 'CORRUPTED_STORAGE',
      message: 'Saved local reprint request data could not be parsed.',
    };
  }
}

export function findDemoReprintRequest(
  receiptId: string,
  transactionId: string
):
  | { ok: true; request: DemoReprintRequest | null }
  | { ok: false; code: 'STORAGE_UNAVAILABLE' | 'CORRUPTED_STORAGE'; message: string } {
  const readResult = readDemoReprintRequestsStore();
  if (!readResult.ok) {
    return readResult;
  }

  const match =
    readResult.store.requests.find(
      (item) => item.receiptId === receiptId && item.transactionId === transactionId
    ) || null;

  return { ok: true, request: match };
}

export function requestDemoOfficeReprint(payment: DemoSavedPayment): ReprintRequestResult {
  const receiptId = deriveReceiptId(payment.transactionId, payment.receiptId);
  const readResult = readDemoReprintRequestsStore();
  if (!readResult.ok) {
    return {
      status: 'storage_error',
      code: readResult.code,
      message: readResult.message,
    };
  }

  // Idempotent guard: reuse existing local reprint request for the exact same receipt
  const existing = readResult.store.requests.find(
    (item) => item.receiptId === receiptId && item.transactionId === payment.transactionId
  );
  if (existing) {
    return {
      status: 'already_requested',
      request: existing,
    };
  }

  const shortCode = generateUniqueToken().replace(/-/g, '').slice(0, 8).toUpperCase();
  const newRequest: DemoReprintRequest = {
    requestId: `RPR-DEMO-${shortCode}`,
    receiptId,
    transactionId: payment.transactionId,
    loanId: payment.loanId,
    customerId: payment.customerId,
    requestedAtIso: new Date().toISOString(),
    status: 'queued_locally',
    isLocalDemoOnly: true,
    syncedToServer: false,
  };

  const nextStore: DemoReprintRequestsStoreV1 = {
    version: DEMO_PAYMENTS_SCHEMA_VERSION,
    requests: [newRequest, ...readResult.store.requests],
  };

  try {
    window.localStorage.setItem(
      DEMO_REPRINT_REQUESTS_STORAGE_KEY,
      JSON.stringify(nextStore)
    );
  } catch (err) {
    const isQuotaError =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      status: 'storage_error',
      code: 'STORAGE_WRITE_FAILED',
      message: isQuotaError
        ? 'Local device storage is full. Unable to save reprint request.'
        : 'Unable to write the local demo reprint request.',
    };
  }

  return {
    status: 'requested',
    request: newRequest,
  };
}
