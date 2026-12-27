import type { AxiosError } from 'axios';
import { baseApi } from '../../app/baseApi';
import { store } from '../../app/store';
import { api, refreshSession, setAccessToken, setSessionExpiredHandler } from '../../lib/api';
import { serverUnreachable, sessionLoaded, signedOut } from './authSlice';
import type { AuthResponse, SessionInfo } from './types';

/**
 * All tabs share one server session, including its active organization. When that changes,
 * the other tabs reload so they cannot act on an organization they no longer show.
 */
const channel = new BroadcastChannel('session');
channel.onmessage = () => window.location.reload();
const notifyOtherTabs = () => channel.postMessage('changed');

/** Cached data belongs to one user and one organization, so it must not outlive either. */
const clearCache = () => store.dispatch(baseApi.util.resetApiState());

export function endSession(): void {
  setAccessToken(null);
  store.dispatch(signedOut());
  clearCache();
}

setSessionExpiredHandler(endSession);

export async function restoreSession(): Promise<void> {
  try {
    store.dispatch(sessionLoaded((await refreshSession()).session));
  } catch (error) {
    const isSignedOut = (error as AxiosError).response?.status === 401;
    store.dispatch(isSignedOut ? signedOut() : serverUnreachable());
  }
}

export async function authenticate(path: '/auth/login' | '/auth/register', body: object): Promise<void> {
  const { data } = await api.post<AuthResponse>(path, body);
  setAccessToken(data.accessToken);
  store.dispatch(sessionLoaded(data.session));
  notifyOtherTabs();
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
  endSession();
  notifyOtherTabs();
}

/** For calls that answer with the updated session. */
export async function updateSession(method: 'post' | 'patch', path: string, body: object): Promise<void> {
  const previous = store.getState().auth.session?.activeOrganization?.id;
  const { data } = await api.request<SessionInfo>({ method, url: path, data: body });
  store.dispatch(sessionLoaded(data));
  if (data.activeOrganization?.id !== previous) {
    clearCache();
    notifyOtherTabs();
  }
}

export async function reloadSession(): Promise<void> {
  store.dispatch(sessionLoaded((await api.get<SessionInfo>('/auth/me')).data));
}
