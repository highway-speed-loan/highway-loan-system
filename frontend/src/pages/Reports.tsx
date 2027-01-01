import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import type {
  ExportFormat,
  FinancialReportData,
  ReportPeriod,
  ReportRow,
  ReportType,
} from '../data/reportsData';
import {
  exportFinancialReport,
  fetchFinancialReport,
} from '../services/reportsService';
import './Reports.css';

const REPORT_TYPES: { key: ReportType; label: string }[] = [
  { key: 'collections', label: 'Collections' },
  { key: 'disbursed', label: 'Disbursed loans' },
  { key: 'defaults', label: 'Defaults & overdue' },
];

const REPORT_PERIODS: { key: ReportPeriod; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
];

function isValidReportType(value: string | null): value is ReportType {
  return value === 'collections' || value === 'disbursed' || value === 'defaults';
}

function isValidPeriod(value: string | null): value is ReportPeriod {
  return value === 'daily' || value === 'weekly' || value === 'monthly' || value === 'yearly';
}

function computeNiceMax(values: number[]): number {
  const peak = Math.max(0, ...values);
  if (peak <= 0) return 1000;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  const normalized = peak / magnitude;
  const step = normalized <= 2 ? 0.5 : normalized <= 5 ? 1 : 2;
  return Math.ceil(peak / (magnitude * step)) * magnitude * step;
}

function statusClassName(status: ReportRow['status']): string {
  switch (status) {
    case 'Current':
    case 'Recorded':
      return 'status status-current';
    case 'Overdue':
    case 'Day 5 Escalated':
      return 'status status-overdue';
    case 'Day 4 Reminder':
      return 'status rpt-status-amber';
    default:
      return 'status status-settled';
  }
}

function formatCompactTick(value: number): string {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(value);
}

const Reports: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialType: ReportType = isValidReportType(searchParams.get('type'))
    ? (searchParams.get('type') as ReportType)
    : 'collections';
  const initialPeriod: ReportPeriod = isValidPeriod(searchParams.get('period'))
    ? (searchParams.get('period') as ReportPeriod)
    : 'monthly';
  const initialDate = searchParams.get('date') || '2026-10-21';

  const [reportType, setReportType] = useState<ReportType>(initialType);
  const [period, setPeriod] = useState<ReportPeriod>(initialPeriod);
  const [referenceDate, setReferenceDate] = useState<string>(initialDate);
  const [search, setSearch] = useState('');

  const [report, setReport] = useState<FinancialReportData | null>(null);
  const [dataSource, setDataSource] = useState<'api' | 'fallback'>('fallback');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const syncParams = useCallback(
    (nextType: ReportType, nextPeriod: ReportPeriod, nextDate: string) => {
      setSearchParams(
        { type: nextType, period: nextPeriod, date: nextDate },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchFinancialReport(
          { type: reportType, period, date: referenceDate },
          controller.signal,
        );
        if (!cancelled) {
          setReport(result.data);
          setDataSource(result.source);
        }
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load financial report right now.',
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

    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener('loan-store-updated', handleStoreUpdate);
    };
  }, [reportType, period, referenceDate, reloadTick]);

  const handleSelectType = (nextType: ReportType) => {
    setReportType(nextType);
    setExportFeedback(null);
    syncParams(nextType, period, referenceDate);
  };

  const handleSelectPeriod = (nextPeriod: ReportPeriod) => {
    setPeriod(nextPeriod);
    setExportFeedback(null);
    syncParams(reportType, nextPeriod, referenceDate);
  };

  const handleDateChange = (nextDate: string) => {
    setReferenceDate(nextDate);
    setExportFeedback(null);
    syncParams(reportType, period, nextDate);
  };

  const handleExport = async (format: ExportFormat) => {
    if (!report || exportingFormat) return;
    setExportingFormat(format);
    setExportFeedback(null);
    try {
      const result = await exportFinancialReport(
        { type: reportType, period, date: referenceDate, format },
        report,
      );
      setExportFeedback({
        tone: 'success',
        message:
          result.mode === 'api'
            ? `Exported ${result.filename} from server.`
            : format === 'xlsx'
              ? `Downloaded ${result.filename} (Excel-compatible CSV preview).`
              : `Opened print dialog to save ${result.filename} as PDF.`,
      });
    } catch (err) {
      setExportFeedback({
        tone: 'error',
        message:
          err instanceof Error
            ? `Export failed: ${err.message}`
            : 'Could not export report. Please try again.',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const filteredRows = useMemo(() => {
    if (!report) return [];
    const query = search.trim().toLowerCase();
    if (!query) return report.rows;
    return report.rows.filter((row) =>
      `${row.reference} ${row.subReference} ${row.customerName} ${row.customerId} ${row.status}`
        .toLowerCase()
        .includes(query),
    );
  }, [report, search]);

  const chartMax = useMemo(() => {
    if (!report || report.chartData.length === 0) return 1000;
    const allValues = report.chartData.flatMap((pt) =>
      pt.secondaryValue !== undefined
        ? [pt.primaryValue, pt.secondaryValue]
        : [pt.primaryValue],
    );
    return computeNiceMax(allValues);
  }, [report]);

  const getKpiIcon = (tone: FinancialReportData['kpis'][number]['tone']) => {
    if (tone === 'green') return <TrendingUp size={16} />;
    if (tone === 'amber') return <AlertTriangle size={16} />;
    if (tone === 'red') return <Landmark size={16} />;
    return <BarChart3 size={16} />;
  };

  return (
    <main className="content rpt-page">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>Reports</h1>
          <p className="muted">
            Financial summaries for collections, loan disbursals, and overdue accounts.
          </p>
        </div>

        <div className="rpt-heading-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => void handleExport('pdf')}
            disabled={loading || !report || exportingFormat !== null}
          >
            <FileText size={15} />
            <span>{exportingFormat === 'pdf' ? 'Preparing PDF…' : 'Export PDF'}</span>
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => void handleExport('xlsx')}
            disabled={loading || !report || report.rows.length === 0 || exportingFormat !== null}
          >
            <FileSpreadsheet size={15} />
            <span>{exportingFormat === 'xlsx' ? 'Exporting…' : 'Export Excel'}</span>
          </button>
        </div>
      </div>

      {/* Category Tabs + Period Controls */}
      <div className="rpt-toolbar">
        <div className="tabs rpt-type-tabs" role="tablist" aria-label="Report category">
          {REPORT_TYPES.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={reportType === item.key}
              className={reportType === item.key ? 'selected' : ''}
              onClick={() => handleSelectType(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="rpt-period-controls">
          <div className="rpt-segmented" role="group" aria-label="Report period">
            {REPORT_PERIODS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={period === item.key ? 'active' : ''}
                onClick={() => handleSelectPeriod(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="rpt-date-picker" aria-label="Reference date">
            <Calendar size={15} />
            <input
              type="date"
              value={referenceDate}
              onChange={(e) => handleDateChange(e.target.value)}
            />
          </label>
        </div>
      </div>

      {/* Export Feedback Banner */}
      {exportFeedback && (
        <div
          className={`rpt-feedback ${exportFeedback.tone === 'error' ? 'is-error' : 'is-success'}`}
          role="status"
        >
          <Download size={16} />
          <span>{exportFeedback.message}</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <section className="card rpt-error-card" role="alert">
          <div className="rpt-error-info">
            <AlertTriangle size={18} />
            <div>
              <b>Could not load report data</b>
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
        <>
          <div className="rpt-kpi-grid" aria-busy="true">
            {[0, 1, 2, 3].map((idx) => (
              <div className="card rpt-kpi-card rpt-skeleton" key={idx}>
                <div className="rpt-skel-line short" />
                <div className="rpt-skel-line big" />
                <div className="rpt-skel-line medium" />
              </div>
            ))}
          </div>
          <div className="card rpt-skeleton-panel" aria-busy="true">
            <div className="rpt-skel-line medium" />
            <div className="rpt-skel-chart" />
          </div>
        </>
      )}

      {/* Loaded Report Content */}
      {!loading && !error && report && (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="rpt-kpi-grid">
            {report.kpis.map((kpi) => (
              <div className="card rpt-kpi-card" key={kpi.label}>
                <div className="rpt-kpi-top">
                  <span className={`rpt-icon-box tone-${kpi.tone}`}>
                    {getKpiIcon(kpi.tone)}
                  </span>
                  <span>{kpi.label}</span>
                </div>
                <div className="rpt-kpi-value">{kpi.value}</div>
                <div className="rpt-kpi-sub">{kpi.subtext}</div>
              </div>
            ))}
          </div>

          {/* Analytics Grid: Chart + Report Metadata */}
          <div className="rpt-analytics-grid">
            <section className="card rpt-panel">
              <div className="rpt-panel-head">
                <div>
                  <h2>{report.chartTitle}</h2>
                  <p className="muted">{report.chartSubtitle}</p>
                </div>
                <div className="rpt-legend">
                  <span className="rpt-legend-item">
                    <i className="rpt-dot primary" />
                    {report.primarySeriesLabel}
                  </span>
                  {report.secondarySeriesLabel && (
                    <span className="rpt-legend-item">
                      <i className="rpt-dot secondary" />
                      {report.secondarySeriesLabel}
                    </span>
                  )}
                </div>
              </div>

              {report.chartData.length > 0 ? (
                <div className="rpt-chart">
                  <div className="rpt-y-axis">
                    <span>{formatCompactTick(chartMax)}</span>
                    <span>{formatCompactTick(Math.round(chartMax / 2))}</span>
                    <span>0</span>
                  </div>
                  <div
                    className="rpt-bars"
                    style={{
                      gridTemplateColumns: `repeat(${report.chartData.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {report.chartData.map((point) => {
                      const primaryHeight = Math.round((point.primaryValue / chartMax) * 100);
                      const secondaryHeight =
                        point.secondaryValue !== undefined
                          ? Math.round((point.secondaryValue / chartMax) * 100)
                          : null;

                      return (
                        <div className="rpt-bar-col" key={point.label}>
                          <span className={`rpt-bar-val ${point.highlight ? 'is-highlight' : ''}`}>
                            {point.primaryValue.toLocaleString('en-LK')}
                          </span>
                          <div className="rpt-bar-pair">
                            {secondaryHeight !== null && (
                              <div className="rpt-bar-track">
                                <div
                                  className="rpt-bar-fill secondary"
                                  style={{ height: `${secondaryHeight}%` }}
                                  title={`${report.secondarySeriesLabel}: LKR ${point.secondaryValue?.toLocaleString('en-LK')}`}
                                />
                              </div>
                            )}
                            <div className="rpt-bar-track">
                              <div
                                className="rpt-bar-fill primary"
                                style={{ height: `${primaryHeight}%` }}
                                title={`${report.primarySeriesLabel}: LKR ${point.primaryValue.toLocaleString('en-LK')}`}
                              />
                            </div>
                          </div>
                          <span className={`rpt-bar-label ${point.highlight ? 'is-highlight' : ''}`}>
                            {point.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rpt-empty-chart">
                  <BarChart3 size={24} />
                  <p>No data points recorded for {report.periodDisplayLabel}.</p>
                </div>
              )}
            </section>

            <aside className="card rpt-panel rpt-meta-panel">
              <div>
                <h2>Report snapshot</h2>
                <p className="muted">Colombo Branch · LKR</p>

                <dl className="rpt-meta-list">
                  <div>
                    <dt>Report type</dt>
                    <dd>
                      {REPORT_TYPES.find((t) => t.key === report.type)?.label}
                    </dd>
                  </div>
                  <div>
                    <dt>Reporting window</dt>
                    <dd>{report.periodDisplayLabel}</dd>
                  </div>
                  <div>
                    <dt>Generated</dt>
                    <dd>{report.generatedAt}</dd>
                  </div>
                  <div>
                    <dt>Data source</dt>
                    <dd>
                      <span
                        className={`status ${
                          dataSource === 'api' ? 'status-current' : 'status-settled'
                        }`}
                      >
                        {dataSource === 'api' ? 'Live backend API' : 'Local sync preview'}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rpt-policy-note">
                <b>Audit &amp; export policy</b>
                <p>
                  All figures reflect Sri Lankan Rupees (LKR) under the 10% flat
                  monthly interest schedule and 5-day overdue escalation rule.
                </p>
              </div>
            </aside>
          </div>

          {/* Breakdown Table */}
          <section className="card register">
            <div className="rpt-table-head">
              <div>
                <h2>{report.tableTitle}</h2>
                <p className="muted">{report.tableSubtitle}</p>
              </div>
              <div className="rpt-table-search">
                <input
                  className="search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="⌕  Filter by ID, customer or status"
                />
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{report.columns.reference}</th>
                    <th>{report.columns.customer}</th>
                    <th>{report.columns.date}</th>
                    <th>{report.columns.primary}</th>
                    <th>{report.columns.secondary}</th>
                    <th>{report.columns.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        {row.linkTo ? (
                          <Link className="rpt-row-link" to={row.linkTo}>
                            <b>{row.reference}</b>
                            <small>{row.subReference}</small>
                          </Link>
                        ) : (
                          <>
                            <b>{row.reference}</b>
                            <small>{row.subReference}</small>
                          </>
                        )}
                      </td>
                      <td>
                        <Link className="rpt-row-link" to={`/admin/customers/${row.customerId}`}>
                          <b>{row.customerName}</b>
                          <small>{row.customerId}</small>
                        </Link>
                      </td>
                      <td>{row.dateLabel}</td>
                      <td className="rpt-num">
                        <b>{row.metricPrimary}</b>
                      </td>
                      <td className="rpt-num">{row.metricSecondary}</td>
                      <td>
                        <span className={statusClassName(row.status)}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="empty-row">
                        {report.rows.length === 0
                          ? `No ${report.type} records found for ${report.periodDisplayLabel}.`
                          : 'No records match your search filter.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="register-footer">
              <span>{report.summaryFooter}</span>
              <span>Colombo branch · LKR</span>
            </div>
          </section>
        </>
      )}
    </main>
  );
};

export default Reports;
