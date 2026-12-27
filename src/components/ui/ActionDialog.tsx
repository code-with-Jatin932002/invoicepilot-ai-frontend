import type { ReactNode } from 'react';
import { useSubmit } from '../../hooks/useSubmit';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface Props {
  title: string;
  confirmLabel: string;
  onConfirm: (values: Record<string, string>) => Promise<unknown>;
  onClose: () => void;
  /** Explanation and, if needed, named inputs. */
  children: ReactNode;
}

/** Confirms an action. Closes on success and shows the error in place otherwise. */
export function ActionDialog({ title, confirmLabel, onConfirm, onClose, children }: Props) {
  const { onSubmit, pending, error } = useSubmit(async (values) => {
    await onConfirm(values);
    onClose();
  });
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error.message}</Alert>}
        <div className="space-y-4 text-sm text-muted">{children}</div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Go back
          </Button>
          <Button type="submit" pending={pending}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
