import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/Field';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { useDecideItemsMutation, type ItemComparison, type Matching } from './api';
import { ComparisonTable } from './ComparisonTable';

const NOT_ORDERED = 'none';

interface Props {
  invoiceId: string;
  matching: Matching;
  canDecide: boolean;
}

/** Every invoice item next to the item of the order it stands for, then what is not billed. */
export function ItemList({ invoiceId, matching, canDecide }: Props) {
  const [decideItems, { isLoading }] = useDecideItemsMutation();
  const toast = useToast();
  const { items, orderItems, currency, invoiceCurrency } = matching;

  const decide = (item: ItemComparison, orderItemId: string | null) =>
    decideItems({ invoiceId, items: [{ invoiceItemId: item.invoiceItemId!, orderItemId }] })
      .unwrap()
      .then(() => toast('Pair saved'))
      .catch((err: ApiError) => toast(err.message, 'error'));

  const badge = (item: ItemComparison) => {
    if (!item.invoiceItemId) return <Badge tone="caution">Not billed</Badge>;
    if (item.source === 'AI' && item.orderItemId) return <Badge tone="caution">Suggested by AI</Badge>;
    if (item.source === 'PERSON') return <Badge tone="neutral">{item.orderItemId ? 'Paired by hand' : 'Not ordered'}</Badge>;
    return item.orderItemId ? null : <Badge tone="negative">Not found on the order</Badge>;
  };

  return (
    <ul className="divide-y divide-line-strong border-t border-line">
      {items.map((item, index) => (
        <li key={item.invoiceItemId ?? item.orderItemId} className="grid gap-x-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-3 px-5 pt-4 pb-2 text-sm lg:pb-4">
            {badge(item)}
            <dl className="space-y-2">
              {(
                [
                  ['Order', item.orderText],
                  ['Invoice', item.invoiceText],
                ] as const
              ).map(
                ([label, text]) =>
                  text && (
                    <div key={label}>
                      <dt className="text-xs text-muted">{label}</dt>
                      <dd className="line-clamp-4 break-words text-ink">{text}</dd>
                    </div>
                  ),
              )}
            </dl>
            {item.source === 'AI' && item.reason && <p className="text-muted">AI: {item.reason}</p>}
            {canDecide && item.invoiceItemId && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-0 flex-1 basis-48">
                  <SelectField
                    label={`Item of the order for invoice item ${index + 1}`}
                    hideLabel
                    disabled={isLoading}
                    value={item.orderItemId ?? (item.source === 'PERSON' ? NOT_ORDERED : '')}
                    onChange={(e) => void decide(item, e.target.value === NOT_ORDERED ? null : e.target.value)}
                    options={[
                      { value: '', label: 'Choose the item of the order', disabled: true },
                      ...orderItems.map((o) => ({ value: o.id, label: o.description ?? 'No description' })),
                      { value: NOT_ORDERED, label: 'Was not ordered' },
                    ]}
                  />
                </div>
                {item.source === 'AI' && item.orderItemId && (
                  <Button pending={isLoading} onClick={() => void decide(item, item.orderItemId)}>
                    Confirm
                  </Button>
                )}
              </div>
            )}
          </div>
          <div className="min-w-0 pb-2">
            <ComparisonTable
              caption={`Comparison of ${item.invoiceText ?? item.orderText ?? `item ${index + 1}`}`}
              rows={item.rows}
              currency={currency}
              invoiceCurrency={invoiceCurrency}
              isItem
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
