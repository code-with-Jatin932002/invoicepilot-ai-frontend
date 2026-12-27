import { useState } from 'react';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Button } from '../../components/ui/Button';
import { TextareaField } from '../../components/ui/Field';
import { useToast } from '../../hooks/useToast';
import { useTakeStepMutation, type Decision } from './api';

const DECISIONS: Record<Decision, { button: string; title: string; explanation: string; done: string; variant: 'primary' | 'secondary' | 'danger' }> = {
  approve: {
    button: 'Approve',
    title: 'Approve invoice',
    explanation: 'The invoice is released for payment. Nothing is paid automatically.',
    done: 'Invoice approved',
    variant: 'primary',
  },
  'request-changes': {
    button: 'Request changes',
    title: 'Request changes',
    explanation: 'The invoice goes back to review and has to be submitted again.',
    done: 'Changes requested',
    variant: 'secondary',
  },
  reject: {
    button: 'Reject',
    title: 'Reject invoice',
    explanation: 'The invoice is closed and will not be paid. This cannot be undone.',
    done: 'Invoice rejected',
    variant: 'danger',
  },
};

interface Props {
  invoiceId: string;
  /** The request that is on the screen. Null to reject an invoice that was not submitted. */
  approvalId: string | null;
  label: string;
  allowed: Decision[];
}

/** Every decision asks for confirmation, because it affects payment. */
export function DecisionButtons({ invoiceId, approvalId, label, allowed }: Props) {
  // Keeps the request that the user saw, even if the page gets newer data while the dialog is open.
  const [open, setOpen] = useState<{ decision: Decision; approvalId: string | null } | null>(null);
  const [takeStep] = useTakeStepMutation();
  const toast = useToast();
  const chosen = open && DECISIONS[open.decision];
  const needsReason = open?.decision !== 'approve';

  return (
    <div className="flex flex-wrap gap-2">
      {allowed.map((decision) => (
        <Button
          key={decision}
          size="sm"
          variant={DECISIONS[decision].variant}
          aria-label={`${DECISIONS[decision].button}: ${label}`}
          onClick={() => setOpen({ decision, approvalId })}
        >
          {DECISIONS[decision].button}
        </Button>
      ))}
      {open && chosen && (
        <ActionDialog
          title={`${chosen.title}: ${label}`}
          confirmLabel={chosen.title}
          onClose={() => setOpen(null)}
          onConfirm={async ({ comment }) => {
            await takeStep({
              invoiceId,
              step: open.decision,
              approvalId: open.approvalId,
              comment: comment?.trim() || undefined,
            }).unwrap();
            toast(chosen.done);
          }}
        >
          <p>{chosen.explanation}</p>
          <TextareaField
            label={needsReason ? 'Reason' : 'Comment (optional)'}
            name="comment"
            required={needsReason}
            maxLength={1000}
            hint="The people who uploaded and submitted it will see this."
          />
        </ActionDialog>
      )}
    </div>
  );
}
