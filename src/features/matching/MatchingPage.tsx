import { Sparkles } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { formatMoney } from '../../lib/format';
import { AiTextPanel } from '../ai/AiTextPanel';
import { useCan } from '../auth/hooks';
import { invoiceName, useGetInvoiceQuery, type InvoiceDetail } from '../invoices/api';
import { OrderPanel } from '../invoices/OrderPanel';
import { showValue, useDecideItemsMutation, useGetMatchingQuery, useSuggestItemsMutation, type Matching } from './api';
import { ComparisonTable } from './ComparisonTable';
import { FindingList } from './FindingList';
import { ItemList } from './ItemList';
import { MatchStatusBadge } from './MatchStatusBadge';

/** The three amounts that matter most, before any detail. */
function Totals({ matching }: { matching: Matching }) {
  const total = matching.comparisons.find((c) => c.field === 'total');
  if (!total) return null;
  const { currency, invoiceCurrency } = matching;
  const isDifferent = total.result === 'DIFFERENT';
  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      {(
        [
          [total.ordered ? 'Expected from the order' : 'Purchase order', showValue(total.expected, 'money', currency), ''],
          ['Invoice', showValue(total.actual, 'money', invoiceCurrency ?? currency), ''],
          ['Difference', showValue(total.difference, 'money', currency, true), isDifferent ? 'text-negative' : ''],
        ] as const
      ).map(([label, value, color]) => (
        <div key={label}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd className={`mt-0.5 text-xl font-semibold break-words tabular-nums ${color || 'text-ink'}`}>
            {value ?? 'Not comparable'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function limitsText({ limits, currency }: Matching) {
  const { quantityPercent, pricePercent, amountPercent, amount } = limits;
  const amounts = amount && currency ? formatMoney(amount, currency) : null;
  return `Accepted differences: quantity ${quantityPercent}%, unit price ${pricePercent}%, amounts ${amountPercent}%${
    amounts ? ` or ${amounts}, whichever is more` : ''
  }.`;
}

function Match({ invoice, matching }: { invoice: InvoiceDetail; matching: Matching }) {
  const can = useCan();
  const toast = useToast();
  const [suggestItems, suggestion] = useSuggestItemsMutation();
  const [decideItems, decision] = useDecideItemsMutation();
  const canDecide = matching.isEditable && can('invoice:review');
  const { findings, order } = matching;
  const suggested = matching.items.filter((i) => i.source === 'AI' && i.orderItemId && i.invoiceItemId);
  const isUnchecked = invoice.extractions.some((e) => e.status === 'SUCCEEDED') && !invoice.review.confirmedBy;

  const ask = () =>
    suggestItems(invoice.id)
      .unwrap()
      .then((result) =>
        toast(result.items.some((i) => i.source === 'AI' && i.orderItemId) ? 'Suggestions are ready to check' : 'The AI found no matching items'),
      )
      .catch((err: ApiError) => toast(err.message, 'error'));
  const confirmAll = () =>
    decideItems({
      invoiceId: invoice.id,
      items: suggested.map((i) => ({ invoiceItemId: i.invoiceItemId!, orderItemId: i.orderItemId })),
    })
      .unwrap()
      .then(() => toast('Pairs saved'))
      .catch((err: ApiError) => toast(err.message, 'error'));

  return (
    <div className="space-y-6">
      <PageHeader
        title={order ? `${invoiceName(invoice)} and ${order.poNumber}` : `${invoiceName(invoice)} without an order`}
        description={<MatchStatusBadge status={matching.status} />}
        back={{ to: `/invoices/${invoice.id}`, label: invoiceName(invoice) }}
      />
      <Panel>
        <div className="space-y-5">
          <div>
            <p className="text-ink">{matching.summary}</p>
            {isUnchecked && invoice.isEditable && (
              <p className="mt-1 text-sm text-muted">
                The invoice values were read by AI and not confirmed yet. Check them against the document first.
              </p>
            )}
          </div>
          <Totals matching={matching} />
        </div>
      </Panel>
      <OrderPanel invoice={invoice} isComparing />
      {findings.length > 0 && (
        <AiTextPanel
          title="Explanation"
          path={`invoices/${invoice.id}/explanation`}
          invitation="Let the AI explain the points below in plain words and suggest next steps."
        />
      )}
      {findings.length > 0 && (
        <Panel title={`${findings.length} ${findings.length === 1 ? 'point' : 'points'} to clear up`} flush>
          <FindingList matching={matching} />
        </Panel>
      )}
      {order && (
        <>
          <Panel title="Order and invoice" flush>
            <ComparisonTable
              caption="Order and invoice"
              rows={matching.comparisons}
              currency={matching.currency}
              invoiceCurrency={matching.invoiceCurrency}
            />
            <p className="border-t border-line px-5 py-3 text-sm text-muted">{limitsText(matching)}</p>
          </Panel>
          <Panel
            title="Line items"
            flush
            action={
              canDecide && (
                <div className="flex flex-wrap justify-end gap-2">
                  {suggested.length > 1 && (
                    <Button variant="secondary" size="sm" pending={decision.isLoading} onClick={() => void confirmAll()}>
                      Confirm all {suggested.length}
                    </Button>
                  )}
                  {matching.canAskAi && (
                    <Button variant="secondary" size="sm" pending={suggestion.isLoading} onClick={() => void ask()}>
                      <Sparkles size={16} aria-hidden />
                      {suggested.length ? 'Ask AI again' : 'Find pairs with AI'}
                    </Button>
                  )}
                </div>
              )
            }
          >
            {matching.items.length ? (
              <ItemList invoiceId={invoice.id} matching={matching} canDecide={canDecide} />
            ) : (
              <p className="px-5 pb-5 text-sm text-muted">There are no line items to compare.</p>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

export function Component() {
  const { id = '' } = useParams();
  const invoice = useGetInvoiceQuery(id);
  const matching = useGetMatchingQuery(id);
  const data =
    invoice.currentData && matching.currentData ? { invoice: invoice.currentData, matching: matching.currentData } : undefined;
  const error = invoice.error ?? matching.error;
  const refetch = () => {
    void invoice.refetch();
    void matching.refetch();
  };
  return (
    <>
      {!data && <PageHeader title="Compare with order" back={{ to: `/invoices/${id}`, label: 'Invoice' }} />}
      <QueryView query={{ data, error, isFetching: invoice.isFetching || matching.isFetching, refetch }}>{(loaded) => <Match key={id} {...loaded} />}</QueryView>
    </>
  );
}
