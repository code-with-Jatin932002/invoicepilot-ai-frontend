import { useState } from 'react';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Button } from '../../components/ui/Button';
import { TextareaField } from '../../components/ui/Field';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useCan } from '../auth/hooks';
import { invoiceName } from '../invoices/api';
import { useDecideDuplicateMutation, type DuplicatePair } from './api';

/** The decision about a pair, or the buttons to make one. No invoice is changed by it. */
export function DuplicateActions({ pair }: { pair: DuplicatePair }) {
  const [dialog, setDialog] = useState<'CONFIRMED' | 'DISMISSED' | null>(null);
  const [decide, { isLoading }] = useDecideDuplicateMutation();
  const can = useCan();
  const toast = useToast();
  const { original, duplicate, status } = pair;
  const ids = { originalId: original.id, duplicateId: duplicate.id };
  const label = `${invoiceName(original)} and ${invoiceName(duplicate)}`;

  return (
    <div className="space-y-3 text-sm">
      {pair.decidedAt && (
        <div>
          <p className="text-muted">
            Decided by {pair.decidedByName}, {formatDateTime(pair.decidedAt)}
          </p>
          {pair.note && <p className="mt-0.5 break-words whitespace-pre-line text-ink">“{pair.note}”</p>}
        </div>
      )}
      {can('discrepancy:review') && status !== 'RESOLVED' && (
        <div className="flex flex-wrap gap-2">
          {status === 'OPEN' ? (
            <>
              <Button variant="secondary" size="sm" aria-label={`Confirm duplicate: ${label}`} onClick={() => setDialog('CONFIRMED')}>
                Confirm duplicate
              </Button>
              <Button variant="ghost" size="sm" aria-label={`Not a duplicate: ${label}`} onClick={() => setDialog('DISMISSED')}>
                Not a duplicate
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              pending={isLoading}
              onClick={() =>
                void decide({ ...ids, decision: null })
                  .unwrap()
                  .then(() => toast('Decision withdrawn'))
                  .catch((err: ApiError) => toast(err.message, 'error'))
              }
            >
              Withdraw decision
            </Button>
          )}
        </div>
      )}
      {dialog && (
        <ActionDialog
          title={dialog === 'CONFIRMED' ? 'Confirm duplicate' : 'Not a duplicate'}
          confirmLabel={dialog === 'CONFIRMED' ? 'Confirm duplicate' : 'Save decision'}
          onClose={() => setDialog(null)}
          onConfirm={async ({ note }) => {
            await decide({ ...ids, decision: dialog, note: note?.trim() || undefined }).unwrap();
            toast(dialog === 'CONFIRMED' ? 'Duplicate confirmed' : 'Marked as not a duplicate');
          }}
        >
          <p>
            {dialog === 'CONFIRMED'
              ? 'The duplicate can no longer be submitted or approved. Nothing is deleted. Reject it on its own page when you are ready.'
              : 'Both invoices can go on. If the details of one of them change, they are compared again.'}
          </p>
          <TextareaField
            label={dialog === 'CONFIRMED' ? 'Comment (optional)' : 'Reason'}
            name="note"
            required={dialog === 'DISMISSED'}
            maxLength={1000}
          />
        </ActionDialog>
      )}
    </div>
  );
}
