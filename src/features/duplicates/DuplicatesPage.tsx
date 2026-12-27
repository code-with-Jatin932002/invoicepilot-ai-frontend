import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { SelectField } from '../../components/ui/Field';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { formatDate } from '../../lib/format';
import { invoiceMoney, invoiceName, type Invoice } from '../invoices/api';
import { InvoiceStatusBadge } from '../invoices/InvoiceTable';
import {
  DUPLICATE_KIND,
  DUPLICATE_STATUS,
  useListDuplicatesQuery,
  type DuplicateKind,
  type DuplicatePair,
  type DuplicateStatus,
  type Sign,
} from './api';
import { DuplicateActions } from './DuplicateActions';

const ROWS: { label: string; sign?: Sign; cell: (invoice: Invoice) => ReactNode }[] = [
  { label: 'Vendor', sign: 'VENDOR', cell: (i) => i.vendorName ?? 'Not set' },
  { label: 'Invoice number', sign: 'NUMBER', cell: (i) => i.invoiceNumber ?? 'Not set' },
  { label: 'Invoice date', sign: 'DATE', cell: (i) => formatDate(i.issueDate) },
  { label: 'Total', sign: 'AMOUNT', cell: (i) => invoiceMoney(i.total, i.currency) },
  { label: 'File', sign: 'FILE', cell: (i) => i.fileName ?? 'None' },
  { label: 'Entered', cell: (i) => formatDate(i.createdAt) },
  { label: 'Status', cell: (i) => <InvoiceStatusBadge status={i.status} /> },
];

function PairCard({ pair }: { pair: DuplicatePair }) {
  const { original, duplicate, kind, status, signs, hasSimilarVendor } = pair;
  const sameness = (sign: Sign | undefined) =>
    sign && signs.includes(sign) ? 'Same' : sign === 'VENDOR' && hasSimilarVendor ? 'Similar' : null;
  const head = (invoice: Invoice, label: string) => (
    <th scope="col" className="w-2/5 py-2 pr-4 align-top font-normal">
      <span className="block text-muted">{label}</span>
      <Link to={`/invoices/${invoice.id}`} className="font-medium break-words text-accent underline">
        {invoiceName(invoice)}
      </Link>
    </th>
  );
  return (
    <Panel>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={DUPLICATE_KIND[kind].tone}>{DUPLICATE_KIND[kind].label}</Badge>
          <Badge tone={DUPLICATE_STATUS[status].tone}>{DUPLICATE_STATUS[status].label}</Badge>
          <p className="basis-full text-sm font-medium text-ink sm:basis-auto">{pair.reason}</p>
        </div>
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">
            {invoiceName(original)} compared with {invoiceName(duplicate)}
          </caption>
          <thead>
            <tr className="border-b border-line">
              <td className="w-1/5" />
              {head(original, 'Original')}
              {head(duplicate, kind === 'EXACT' ? 'Duplicate' : 'Possible duplicate')}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ROWS.map(({ label, sign, cell }) => (
              <tr key={label}>
                <th scope="row" className="py-2 pr-3 align-top font-normal text-muted">
                  {label}
                  {sameness(sign) && (
                    <span className="flex items-center gap-1 text-xs font-medium text-caution">
                      <Check size={12} aria-hidden />
                      {sameness(sign)}
                    </span>
                  )}
                </th>
                <td className="py-2 pr-4 align-top break-words text-ink">{cell(original)}</td>
                <td className="py-2 align-top break-words text-ink">{cell(duplicate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <DuplicateActions pair={pair} />
      </div>
    </Panel>
  );
}

export function Component() {
  const list = useListParams();
  const status = (list.get('status') || 'OPEN') as DuplicateStatus;
  const query = useListDuplicatesQuery({ ...list.query, status, pageSize: 10 });
  return (
    <>
      <PageHeader
        title="Duplicates"
        description="Invoices that may have been entered twice. Nothing is deleted automatically."
      />
      <FilterBar list={list} searchLabel="Search number, vendor or file">
        <div className="w-52">
          <SelectField
            label="Kind"
            hideLabel
            value={list.get('kind')}
            onChange={(e) => list.set('kind', e.target.value)}
            options={[
              { value: '', label: 'Exact and possible' },
              ...(Object.keys(DUPLICATE_KIND) as DuplicateKind[]).map((value) => ({ value, label: `${DUPLICATE_KIND[value].label}s` })),
            ]}
          />
        </div>
        <div className="w-44">
          <SelectField
            label="Status"
            hideLabel
            value={status}
            onChange={(e) => list.set('status', e.target.value === 'OPEN' ? '' : e.target.value)}
            options={Object.entries(DUPLICATE_STATUS).map(([value, { label }]) => ({ value, label }))}
          />
        </div>
      </FilterBar>
      <QueryView query={query}>
        {({ items, total, pageSize, isComplete }) =>
          items.length === 0 ? (
            <Panel>
              <EmptyState title={list.isFiltered ? 'No duplicates match these filters' : 'No duplicates to check'}>
                {!list.isFiltered && 'New invoices are compared by vendor, number, date, amount and file.'}
              </EmptyState>
            </Panel>
          ) : (
            <div className="space-y-6">
              {!isComplete && (
                <p className="text-sm text-muted">There are more pairs than can be shown. Clear up some of these first.</p>
              )}
              {items.map((pair) => (
                <PairCard key={pair.id} pair={pair} />
              ))}
              <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
            </div>
          )
        }
      </QueryView>
    </>
  );
}
