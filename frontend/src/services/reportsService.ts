import {
  buildFallbackFinancialReport,
  type ExportFormat,
  type FinancialReportData,
  type ReportPeriod,
  type ReportType,
} from '../data/reportsData';
import {
  apiDownloadBlob,
  apiGetJson,
  isBackendConfigured,
} from './apiClient';

export interface ReportQueryParams {
  type: ReportType;
  period: ReportPeriod;
  date: string;
}

/**
 * Fetches Admin Reports (A19) data from `GET /api/admin/reports` when
 * `VITE_API_BASE_URL` is configured, or computes canonical fallback data.
 */
export async function fetchFinancialReport(
  params: ReportQueryParams,
  signal?: AbortSignal,
): Promise<{ data: FinancialReportData; source: 'api' | 'fallback' }> {
  if (isBackendConfigured()) {
    const data = await apiGetJson<FinancialReportData>(
      '/admin/reports',
      {
        type: params.type,
        period: params.period,
        date: params.date,
      },
      signal,
    );
    return { data, source: 'api' };
  }

  return {
    data: buildFallbackFinancialReport(params.type, params.period, params.date),
    source: 'fallback',
  };
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildCsvContent(report: FinancialReportData): string {
  const headers = [
    report.columns.reference,
    'Details',
    report.columns.customer,
    'Customer ID',
    report.columns.date,
    report.columns.primary,
    report.columns.secondary,
    report.columns.status,
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...report.rows.map((row) =>
      [
        row.reference,
        row.subReference,
        row.customerName,
        row.customerId,
        row.dateLabel,
        row.metricPrimary,
        row.metricSecondary,
        row.status,
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ];

  return lines.join('\r\n');
}

/**
 * Downloads a PDF or Excel report from `GET /api/admin/reports/export`
 * when the backend is connected, or falls back to a client-side CSV download
 * (for Excel) / print-to-PDF view (for PDF) during offline/demo development.
 */
export async function exportFinancialReport(
  params: ReportQueryParams & { format: ExportFormat },
  report?: FinancialReportData,
): Promise<{ filename: string; mode: 'api' | 'fallback' }> {
  const baseName = `hsl-${params.type}-${params.period}-${params.date}`;

  if (isBackendConfigured()) {
    const { blob, filename } = await apiDownloadBlob('/admin/reports/export', {
      type: params.type,
      period: params.period,
      date: params.date,
      format: params.format,
    });
    const resolvedName = filename || `${baseName}.${params.format}`;
    triggerBrowserDownload(blob, resolvedName);
    return { filename: resolvedName, mode: 'api' };
  }

  if (params.format === 'xlsx') {
    const csv = report ? buildCsvContent(report) : '';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const filename = `${baseName}.csv`;
    triggerBrowserDownload(blob, filename);
    return { filename, mode: 'fallback' };
  }

  window.print();
  return { filename: `${baseName}.pdf`, mode: 'fallback' };
}
