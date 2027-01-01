import {
  buildFallbackDashboardSummary,
  type DashboardSummary,
} from '../data/reportsData';
import { apiGetJson, isBackendConfigured } from './apiClient';

/**
 * Fetches the Admin Dashboard (A02) summary from the backend REST API
 * (`GET /api/admin/dashboard`) when `VITE_API_BASE_URL` is configured,
 * or builds a live fallback summary from shared client stores.
 */
export async function fetchDashboardSummary(
  signal?: AbortSignal,
): Promise<{ data: DashboardSummary; source: 'api' | 'fallback' }> {
  if (isBackendConfigured()) {
    const data = await apiGetJson<DashboardSummary>('/admin/dashboard', undefined, signal);
    return { data, source: 'api' };
  }

  return {
    data: buildFallbackDashboardSummary(),
    source: 'fallback',
  };
}
