import { useState } from 'react';
import { ActionDialog } from '../../components/ui/ActionDialog';
import { Button } from '../../components/ui/Button';
import { TextareaField } from '../../components/ui/Field';
import { useToast } from '../../hooks/useToast';
import { orderName, useChangeOrderStatusMutation, type PurchaseOrderDetail, type PurchaseOrderStatus } from './api';

interface Action {
  label: string;
  done: string;
  explanation: string;
  variant: 'primary' | 'secondary' | 'danger';
}

const ACTIONS: Partial<Record<PurchaseOrderStatus, Action>> = {
  CANCELLED: {
    label: 'Cancel order',
    done: 'Order cancelled',
    explanation: 'The order stays visible but can no longer be used. This cannot be undone.',
    variant: 'danger',
  },
  DRAFT: {
    label: 'Return to draft',
    done: 'Order returned to draft',
    explanation: 'The order can be edited again and has to be submitted again afterwards.',
    variant: 'secondary',
  },
  SUBMITTED: {
    label: 'Submit',
    done: 'Order submitted',
    explanation: 'The order goes to a manager for approval and can no longer be edited.',
    variant: 'primary',
  },
  APPROVED: {
    label: 'Approve',
    done: 'Order approved',
    explanation: 'Deliveries can be recorded and invoices linked from now on.',
    variant: 'primary',
  },
  COMPLETED: {
    label: 'Mark as completed',
    done: 'Order completed',
    explanation: 'The order is closed, even if not everything has arrived. This cannot be undone.',
    variant: 'secondary',
  },
};
const ORDER = Object.keys(ACTIONS) as PurchaseOrderStatus[];

/** Shows the changes that the backend allows for this order and this user. */
export function StatusActions({ order }: { order: PurchaseOrderDetail }) {
  const [target, setTarget] = useState<PurchaseOrderStatus | null>(null);
  const [changeStatus] = useChangeOrderStatusMutation();
  const toast = useToast();
  const action = target && ACTIONS[target];

  return (
    <>
      {ORDER.filter((status) => order.availableStatuses.includes(status)).map((status) => (
        <Button key={status} variant={ACTIONS[status]!.variant} onClick={() => setTarget(status)}>
          {ACTIONS[status]!.label}
        </Button>
      ))}
      {target && action && (
        <ActionDialog
          title={`${action.label}: ${orderName(order)}`}
          confirmLabel={action.label}
          onClose={() => setTarget(null)}
          onConfirm={async ({ reason }) => {
            await changeStatus({ id: order.id, status: target, ...(reason ? { reason } : {}) }).unwrap();
            toast(action.done);
          }}
        >
          <p>{action.explanation}</p>
          {(target === 'CANCELLED' || target === 'DRAFT') && (
            <TextareaField
              label={target === 'CANCELLED' ? 'Reason' : 'Reason (optional)'}
              name="reason"
              required={target === 'CANCELLED'}
              maxLength={500}
            />
          )}
        </ActionDialog>
      )}
    </>
  );
}
