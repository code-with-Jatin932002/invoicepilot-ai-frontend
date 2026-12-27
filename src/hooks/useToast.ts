import { useCallback } from 'react';
import { useAppDispatch } from '../app/store';
import { toastAdded, type Toast } from '../components/ui/toastSlice';

export function useToast() {
  const dispatch = useAppDispatch();
  return useCallback((message: string, tone?: Toast['tone']) => dispatch(toastAdded(message, tone)), [dispatch]);
}
