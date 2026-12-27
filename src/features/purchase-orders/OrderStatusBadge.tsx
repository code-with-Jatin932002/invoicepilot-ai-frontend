import { Badge } from '../../components/ui/Badge';
import { PO_STATUS, type PurchaseOrder } from './api';

export const OrderStatusBadge = ({ order }: { order: PurchaseOrder }) =>
  order.isReading ? (
    <Badge tone="info">Reading</Badge>
  ) : (
    <Badge tone={PO_STATUS[order.status].tone}>{PO_STATUS[order.status].label}</Badge>
  );
