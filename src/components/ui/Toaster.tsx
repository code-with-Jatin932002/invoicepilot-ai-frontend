import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/store';
import { toastDismissed, type Toast } from './toastSlice';

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    // Errors stay until dismissed.
    if (toast.tone === 'error') return;
    const timer = setTimeout(() => dispatch(toastDismissed(toast.id)), 5000);
    return () => clearTimeout(timer);
  }, [dispatch, toast]);

  const Icon = toast.tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <li className="pointer-events-auto flex items-start gap-3 rounded-lg border border-line bg-surface p-3.5 text-sm text-ink shadow-lg">
      <Icon size={18} aria-hidden className={toast.tone === 'error' ? 'text-negative' : 'text-positive'} />
      <p className="flex-1">{toast.message}</p>
      <button
        type="button"
        aria-label="Dismiss"
        className="text-muted hover:text-ink"
        onClick={() => dispatch(toastDismissed(toast.id))}
      >
        <X size={16} aria-hidden />
      </button>
    </li>
  );
}

export function Toaster() {
  const toasts = useAppSelector((state) => state.toasts);
  return (
    <ul
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 space-y-2 sm:left-auto sm:w-96"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </ul>
  );
}
