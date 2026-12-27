import type { ReactNode } from 'react';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { DetailList } from '../../components/ui/DetailList';
import { Panel } from '../../components/ui/Panel';
import { formatDate, formatNumber } from '../../lib/format';
import { invoiceMoney, type InvoiceDetail } from './api';
import { SECTIONS, type InvoiceField } from './fields';

type Item = InvoiceDetail['items'][number];
const notSet = <span className="text-muted">Not set</span>;

/** Shows each value with where it comes from: printed, corrected by a person, or only calculated. */
export function InvoiceFacts({ invoice }: { invoice: InvoiceDetail }) {
  const { issues, calculated, corrected } = invoice.review;
  const flagged = new Set<string | null>(issues.map((issue) => issue.field));
  const money = (value: string | null) => (value === null ? notSet : invoiceMoney(value, invoice.currency));

  const show = (name: InvoiceField, kind: string): ReactNode => {
    const value = invoice[name];
    if (value === null) return notSet;
    if (kind === 'date') return formatDate(value);
    if (kind === 'money') return invoiceMoney(value, invoice.currency);
    return <span className="whitespace-pre-line">{value}</span>;
  };

  const optional: (Column<Item> & { isUsed: (item: Item) => boolean })[] = [
    { header: 'Tax %', align: 'right', cell: (i) => (i.taxRate ? formatNumber(i.taxRate) : notSet), isUsed: (i) => !!i.taxRate },
    { header: 'Tax', align: 'right', cell: (i) => money(i.taxAmount), isUsed: (i) => !!i.taxAmount },
  ];

  return (
    <>
      {SECTIONS.map((section) => (
        <Panel key={section.title} title={section.title}>
          <DetailList
            items={section.fields.map(({ name, label, kind }) => [
              label,
              <div key={name}>
                <span className={`${flagged.has(name) ? 'rounded bg-caution-soft px-1 text-caution' : ''} ${name === 'total' ? 'font-semibold' : ''}`}>
                  {show(name, kind)}
                </span>
                {calculated[name] && (
                  <p className="text-muted">Calculated, not printed: {invoiceMoney(calculated[name], invoice.currency)}</p>
                )}
                {name in corrected && (
                  <p className="text-muted">Corrected. The AI read: {corrected[name] ?? 'nothing'}</p>
                )}
              </div>,
            ])}
          />
        </Panel>
      ))}
      <Panel title="Line items" description={'items' in corrected ? 'Corrected after the AI reading.' : undefined} flush>
        {invoice.items.length ? (
          <div className="overflow-x-auto">
            <DataTable
              caption="Line items"
              rows={invoice.items}
              columns={[
                {
                  header: 'Item',
                  cell: (i) => (
                    <>
                      {i.name ?? i.description}
                      {i.name && i.description && <p className="font-normal text-muted">{i.description}</p>}
                    </>
                  ),
                },
                {
                  header: 'Quantity',
                  align: 'right',
                  cell: (i) => (i.quantity ? `${formatNumber(i.quantity)} ${i.unit ?? ''}` : notSet),
                },
                { header: 'Unit price', align: 'right', cell: (i) => money(i.unitPrice) },
                // Many invoices state tax only once, so empty columns are left out.
                ...optional.filter((column) => invoice.items.some(column.isUsed)),
                { header: 'Total', align: 'right', cell: (i) => money(i.total) },
              ]}
            />
          </div>
        ) : (
          <p className="px-5 pb-5 text-sm text-muted">No line items yet.</p>
        )}
      </Panel>
    </>
  );
}
