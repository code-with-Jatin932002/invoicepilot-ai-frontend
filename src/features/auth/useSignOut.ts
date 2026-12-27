import { useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { toApiError } from '../../lib/api';
import { logout } from './session';

export function useSignOut() {
  const [pending, setPending] = useState(false);
  const toast = useToast();
  const signOut = async () => {
    setPending(true);
    try {
      await logout();
    } catch (err) {
      toast(toApiError(err).message, 'error');
      setPending(false);
    }
  };
  return { signOut: () => void signOut(), pending };
}
