import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { InputField } from '../../components/ui/Field';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { formatNumber } from '../../lib/format';
import { useReceiveGoodsMutation, type PurchaseOrderDetail } from './api';

export function ReceiveDialog({ order, onClose }: { order: PurchaseOrderDetail; onClose: () => void }) {
  const [quantities, setQuantities] = useState(() => order.items.map((item) => item.receivedQuantity));
  const [receive] = useReceiveGoodsMutation();
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async () => {
    const items = order.items.map((item, index) => ({ id: item.id, receivedQuantity: quantities[index]?.trim() || '0' }));
    await receive({ id: order.id, items }).unwrap();
    toast('Delivery recorded');
    onClose();
  });

  return (
    <Dialog title="Record a delivery" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error.message}</Alert>}
        <p className="text-sm text-muted">
          Enter how much has arrived in total. The order is completed once everything has arrived.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setQuantities(order.items.map((item) => item.quantity ?? '0'))}>
          Everything has arrived
        </Button>
        <ul className="max-h-[45vh] space-y-4 overflow-y-auto pr-1">
          {order.items.map((item, index) => (
            <li key={item.id}>
              <InputField
                label={item.description ?? `Item ${index + 1}`}
                hint={`Ordered: ${formatNumber(item.quantity ?? 0)} ${item.unit ?? ''}`}
                inputMode="decimal"
                value={quantities[index]}
                onChange={(e) => setQuantities((current) => current.map((q, i) => (i === index ? e.target.value : q)))}
                error={fieldError(`items.${index}.receivedQuantity`)}
              />
            </li>
          ))}
        </ul>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" pending={pending}>
            Save delivery
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
