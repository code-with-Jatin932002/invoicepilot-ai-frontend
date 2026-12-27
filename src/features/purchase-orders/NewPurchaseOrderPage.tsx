import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../hooks/useToast';
import { PurchaseOrderForm } from './PurchaseOrderForm';

export function Component() {
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <div className="space-y-6">
      <PageHeader title="New purchase order" back={{ to: '/purchase-orders', label: 'Purchase orders' }} />
      <PurchaseOrderForm
        submitLabel="Create draft"
        onSaved={(order) => {
          toast('Draft created');
          navigate(`/purchase-orders/${order.id}`, { replace: true });
        }}
        onCancel={() => navigate('/purchase-orders')}
      />
    </div>
  );
}
