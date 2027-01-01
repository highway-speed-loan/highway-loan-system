const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '');

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

export class ApiError extends Error {
  status: number;
  details?: string;

  constructor(message: string, status: number, details?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token =
    localStorage.getItem('hsl_auth_token') ||
    localStorage.getItem('authToken');

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function buildUrl(path: string, params?: Record<string, string>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`, window.location.origin);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== '') {
        url.searchParams.set(key, value);
      }
    });
  }

  return url.toString();
}

export async function apiGetJson<T>(
  path: string,
  params?: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(buildUrl(path, params), {
    method: 'GET',
    headers: getAuthHeaders(),
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new ApiError(
      `Request failed (${response.status})`,
      response.status,
      text || response.statusText,
    );
  }

  return (await response.json()) as T;
}

export async function apiSendJson<TRes>(
  method: 'POST' | 'PATCH' | 'PUT',
  path: string,
  body?: unknown,
): Promise<TRes> {
  const headers: Record<string, string> = {
    ...getAuthHeaders(),
    'Content-Type': 'application/json',
  };

  const response = await fetch(buildUrl(path), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new ApiError(
      `Request failed (${response.status})`,
      response.status,
      text || response.statusText,
    );
  }

  return (await response.json()) as TRes;
}

export async function apiDownloadBlob(
  path: string,
  params?: Record<string, string>,
): Promise<{ blob: Blob; filename?: string }> {
  const headers = getAuthHeaders();
  delete headers.Accept;

  const response = await fetch(buildUrl(path, params), {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new ApiError(
      `Export failed (${response.status})`,
      response.status,
      text || response.statusText,
    );
  }

  const disposition = response.headers.get('content-disposition') ?? '';
  const match = disposition.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i);
  const filename = match?.[1] ? decodeURIComponent(match[1].replace(/"/g, '')) : undefined;
  const blob = await response.blob();

  return { blob, filename };
}
