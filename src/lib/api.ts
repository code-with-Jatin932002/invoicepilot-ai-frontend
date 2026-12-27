import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '../features/auth/types';

const baseURL = '/api/v1';
export const api = axios.create({ baseURL });
/** Has no interceptors, so a failed refresh cannot trigger another refresh. */
const plain = axios.create({ baseURL });

// Kept in memory only: a script injected into the page finds no token in storage.
let accessToken: string | null = null;
let onSessionExpired: () => void = () => {};

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler;
};

let pending: Promise<AuthResponse> | null = null;

/** One refresh at a time, also across tabs, because every refresh token works only once. */
export function refreshSession(): Promise<AuthResponse> {
  const request = async () => (await plain.post<AuthResponse>('/auth/refresh')).data;
  // navigator.locks exists only on HTTPS and localhost.
  pending ??= (navigator.locks ? navigator.locks.request('refresh-session', request) : request())
    .then((data) => {
      accessToken = data.accessToken;
      return data;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined;
  if (error.response?.status !== 401 || !config || config.retried || !accessToken) throw error;

  config.retried = true;
  try {
    await refreshSession();
  } catch (refreshError) {
    // A network failure is not a sign-out.
    if ((refreshError as AxiosError).response?.status === 401) {
      accessToken = null;
      onSessionExpired();
    }
    throw error;
  }
  return api(config);
});

export interface ApiError {
  message: string;
  code?: string;
  fields?: Record<string, string[]>;
}

const isApiError = (error: unknown): error is ApiError =>
  typeof error === 'object' && error !== null && !(error instanceof Error) && 'message' in error;

/** Accepts errors from Axios and from RTK Query, which already carry an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;
  if (axios.isAxiosError<{ error?: ApiError }>(error)) {
    return error.response?.data?.error ?? { message: 'The server could not be reached. Please try again.' };
  }
  return { message: 'Something went wrong. Please try again.' };
}
