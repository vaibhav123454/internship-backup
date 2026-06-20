import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/auth.store';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const TOAST_COOLDOWN_MS = 1200;
const READ_REQUEST_RETRY_LIMIT = 2;
const READ_REQUEST_RETRY_BASE_DELAY_MS = 800;
const recentToastMap = new Map<string, number>();

export function extractApiMessage(payload: any) {
  if (!payload) return '';
  if (typeof payload.message === 'string' && payload.message.trim()) return payload.message.trim();
  if (Array.isArray(payload.message) && payload.message.length > 0) {
    return String(payload.message[0] ?? '').trim();
  }
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    return String(payload.errors[0] ?? '').trim();
  }
  if (payload.data && typeof payload.data.message === 'string' && payload.data.message.trim()) {
    return payload.data.message.trim();
  }
  if (payload.data && Array.isArray(payload.data.errors) && payload.data.errors.length > 0) {
    return String(payload.data.errors[0] ?? '').trim();
  }
  return '';
}

export function extractApiErrorMessage(error: any) {
  return (
    extractApiMessage(error?.response?.data) ||
    extractApiMessage(error?.data) ||
    (typeof error?.message === 'string' ? error.message.trim() : '') ||
    ''
  );
}

function showToastOnce(type: 'success' | 'error', message: string) {
  const trimmed = message.trim();
  if (!trimmed) return;

  const key = `${type}:${trimmed}`;
  const now = Date.now();
  const lastShown = recentToastMap.get(key) ?? 0;

  if (now - lastShown < TOAST_COOLDOWN_MS) return;

  recentToastMap.set(key, now);
  if (type === 'success') {
    toast.success(trimmed);
  } else {
    toast.error(trimmed);
  }
}

function isReadRequest(method?: string) {
  return ['get', 'head', 'options'].includes((method ?? '').toLowerCase());
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetryReadRequest(error: any) {
  const method = error?.config?.method;
  if (!isReadRequest(method)) return false;

  const status = error?.response?.status;
  if (status === 401 || status === 403 || status === 404 || status === 422) return false;

  const code = error?.code;
  if (code === 'ERR_CANCELED') return false;

  if (!error?.response) {
    return true;
  }

  return status === 408 || status === 429 || status >= 500;
}

class ApiClient {
  private client: AxiosInstance;
  private refreshPromise: Promise<string | null> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Version': '1',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      (config) => {
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('access_token') || useAuthStore.getState().accessToken;
          if (token) config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    this.client.interceptors.response.use(
      (response) => {
        return response;
      },
      async (error) => {
        const originalRequest = error.config ?? {};
        const refreshRequest = originalRequest.url?.includes('/auth/refresh');
        const retryCount = originalRequest._readRetryCount ?? 0;

        if (!refreshRequest && shouldRetryReadRequest(error) && retryCount < READ_REQUEST_RETRY_LIMIT) {
          originalRequest._readRetryCount = retryCount + 1;
          await wait(READ_REQUEST_RETRY_BASE_DELAY_MS * (retryCount + 1));
          return this.client(originalRequest);
        }

        if (error.response?.status === 401 && !originalRequest._retry && !refreshRequest) {
          originalRequest._retry = true;

          try {
            const refreshToken = localStorage.getItem('refresh_token') || useAuthStore.getState().refreshToken;
            if (!refreshToken) throw new Error('No refresh token');

            const nextAccessToken = await this.refreshAccessToken(refreshToken);
            if (!nextAccessToken) throw new Error('Refresh failed');

            originalRequest.headers = originalRequest.headers ?? {};
            originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
            return this.client(originalRequest);
          } catch (refreshError: any) {
            const refreshStatus = refreshError?.response?.status;
            const refreshMessage = extractApiErrorMessage(refreshError) || 'Session refresh failed';

            if (!refreshStatus || refreshStatus >= 500) {
              showToastOnce('error', refreshMessage);
              return Promise.reject(error);
            }

            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            useAuthStore.getState().clearAuth();
            showToastOnce('error', refreshMessage || 'Your session has expired. Please log in again.');
            if (typeof window !== 'undefined') window.location.href = '/auth/login';
          }
        }

        return Promise.reject(error);
      },
    );
  }

  private async refreshAccessToken(refreshToken: string): Promise<string | null> {
    if (!this.refreshPromise) {
      this.refreshPromise = axios
        .post(`${API_BASE}/auth/refresh`, { refreshToken })
        .then(({ data }) => {
          const accessToken = data?.data?.accessToken;
          const nextRefreshToken = data?.data?.refreshToken;
          if (!accessToken || !nextRefreshToken) {
            throw new Error('Invalid refresh response');
          }

          localStorage.setItem('access_token', accessToken);
          localStorage.setItem('refresh_token', nextRefreshToken);
          useAuthStore.setState({
            accessToken,
            refreshToken: nextRefreshToken,
            isAuthenticated: true,
          });

          return accessToken as string;
        })
        .finally(() => {
          this.refreshPromise = null;
        });
    }

    return this.refreshPromise;
  }

  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get(url, config);
    return response.data as any;
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post(url, data, config);
    return response.data as any;
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put(url, data, config);
    return response.data as any;
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.patch(url, data, config);
    return response.data as any;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete(url, config);
    return response.data as any;
  }

  async upload<T = any>(url: string, formData: FormData, onProgress?: (pct: number) => void): Promise<T> {
    const response = await this.client.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress
        ? (e) => onProgress(Math.round((e.loaded * 100) / (e.total || 1)))
        : undefined,
    });
    return response.data as any;
  }
}

export const api = new ApiClient();
export const apiClient = api;
export default api;
