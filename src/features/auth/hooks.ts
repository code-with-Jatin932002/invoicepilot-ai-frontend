import { useAppSelector } from '../../app/store';
import type { SessionInfo } from './types';

/** For components rendered inside ProtectedRoute. */
export function useSession(): SessionInfo {
  const session = useAppSelector((state) => state.auth.session);
  if (!session) throw new Error('useSession needs a signed-in user');
  return session;
}

/** Reads the token from the URL fragment of an emailed link. */
export const readLinkToken = (hash: string) => new URLSearchParams(hash.slice(1)).get('token') ?? '';

/** Only decides what to show. The backend enforces permissions. */
export function useCan(): (permission: string) => boolean {
  const { activeOrganization } = useSession();
  return (permission) => activeOrganization?.permissions.includes(permission) ?? false;
}
