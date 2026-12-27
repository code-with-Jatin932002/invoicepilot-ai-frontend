import { GitCompareArrows } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { InputField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useDebounced } from '../../hooks/useDebounced';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { useCan } from '../auth/hooks';
import { useGetMatchingQuery } from '../matching/api';
import { MatchStatusBadge } from '../matching/MatchStatusBadge';
import { orderMoney, useListPurchaseOrdersQuery } from '../purchase-orders/api';
import { useLinkOrderMutation, type InvoiceDetail, type LinkedOrder } from './api';

const describe = (order: Pick<LinkedOrder, 'vendorName' | 'total' | 'currency'>) =>
  [order.vendorName, orderMoney(order.total, order.currency)].filter(Boolean).join(', ');

function ChooseOrderDialog({ onChoose, onClose }: { onChoose: (id: string) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const search = useDebounced(text.trim());
  const query = useListPurchaseOrdersQuery({ linkable: 'true', pageSize: 10, page: 1, ...(search ? { search } : {}) });
  return (
    <Dialog title="Link to a purchase order" onClose={onClose}>
      <InputField
        label="Search by number or vendor"
        type="search"
        maxLength={100}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-3 max-h-80 overflow-y-auto">
        <QueryView query={query}>
          {({ items, total }) =>
            items.length ? (
              <>
                <ul className="divide-y divide-line text-sm">
                  {items.map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-4 py-2.5">
                      <div className="min-w-0">
                        <p className="font-medium break-words text-ink">{order.poNumber}</p>
                        <p className="text-muted">{describe({ ...order, vendorName: order.vendor?.name ?? null })}</p>
                      </div>
                      <Button variant="secondary" size="sm" onClick={() => onChoose(order.id)}>
                        Link<span className="sr-only"> {order.poNumber}</span>
                      </Button>
                    </li>
                  ))}
                </ul>
                {total > items.length && <p className="pt-2 text-sm text-muted">Search to find more orders.</p>}
              </>
            ) : (
              <EmptyState title="No approved orders found" />
            )
          }
        </QueryView>
      </div>
    </Dialog>
  );
}

/** The link is always made by a person. An order with the printed number is only suggested. */
export function OrderPanel({ invoice, isComparing }: { invoice: InvoiceDetail; isComparing?: boolean }) {
  const [isChoosing, setIsChoosing] = useState(false);
  const [linkOrder, { isLoading }] = useLinkOrderMutation();
  const can = useCan();
  const toast = useToast();
  const canLink = invoice.isEditable && can('invoice:review');
  const { purchaseOrder, suggestedOrder } = invoice;
  const { currentData: matching } = useGetMatchingQuery(invoice.id);
  const candidates = canLink && isComparing ? (matching?.candidates ?? []) : [];

  const link = (purchaseOrderId: string | null) =>
    linkOrder({ id: invoice.id, purchaseOrderId })
      .unwrap()
      .then(() => {
        setIsChoosing(false);
        toast(purchaseOrderId ? 'Purchase order linked' : 'Link removed');
      })
      .catch((err: ApiError) => toast(err.message, 'error'));

  const shown = purchaseOrder ?? (canLink ? suggestedOrder : null);
  return (
    <Panel title="Purchase order" action={!isComparing && matching && <MatchStatusBadge status={matching.status} />}>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        {shown ? (
          <div className="min-w-0">
            <p>
              {!purchaseOrder && <span className="text-muted">Same number as printed: </span>}
              <Link to={`/purchase-orders/${shown.id}`} className="font-medium text-accent underline">
                {shown.poNumber}
              </Link>
            </p>
            <p className="mt-0.5 text-muted">{describe(shown)}</p>
          </div>
        ) : (
          <p className="text-muted">Not linked to a purchase order.</p>
        )}
        {canLink && (
          <div className="flex flex-wrap gap-2">
            {purchaseOrder ? (
              <Button variant="secondary" size="sm" pending={isLoading} onClick={() => void link(null)}>
                Remove link
              </Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" onClick={() => setIsChoosing(true)}>
                  Choose order
                </Button>
                {suggestedOrder && (
                  <Button size="sm" pending={isLoading} onClick={() => void link(suggestedOrder.id)}>
                    Link
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {candidates.length > 0 && (
        <div className="mt-4 border-t border-line pt-4 text-sm">
          <p className="font-medium text-ink">Open orders of this vendor</p>
          <ul className="mt-1 divide-y divide-line">
            {candidates.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-4 py-2.5">
                <div className="min-w-0">
                  <Link to={`/purchase-orders/${order.id}`} className="font-medium text-accent underline">
                    {order.poNumber}
                  </Link>
                  <p className="text-muted">{orderMoney(order.total, order.currency)}</p>
                </div>
                <Button variant="secondary" size="sm" pending={isLoading} onClick={() => void link(order.id)}>
                  Link<span className="sr-only"> {order.poNumber}</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!isComparing && matching && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
          <p className="min-w-0 flex-1 basis-56 text-ink">{matching.summary}</p>
          <ButtonLink to={`/invoices/${invoice.id}/matching`} variant="secondary" size="sm">
            <GitCompareArrows size={16} aria-hidden />
            {matching.order ? 'Compare' : 'Find order'}
          </ButtonLink>
        </div>
      )}
      {isChoosing && <ChooseOrderDialog onChoose={(id) => void link(id)} onClose={() => setIsChoosing(false)} />}
    </Panel>
  );
}
