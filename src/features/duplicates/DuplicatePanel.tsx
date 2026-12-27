import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Panel } from '../../components/ui/Panel';
import { invoiceMoney, invoiceName } from '../invoices/api';
import { DUPLICATE_KIND, DUPLICATE_STATUS, useGetDuplicatesOfQuery } from './api';
import { DuplicateActions } from './DuplicateActions';

/** On the page of an invoice. Only there if another invoice looks like it. */
export function DuplicatePanel({ invoiceId }: { invoiceId: string }) {
  const { currentData } = useGetDuplicatesOfQuery(invoiceId);
  if (!currentData?.length) return null;
  return (
    <Panel title="Similar invoices">
      <ul className="divide-y divide-line">
        {currentData.map((pair) => {
          const isDuplicate = pair.duplicate.id === invoiceId;
          const other = isDuplicate ? pair.original : pair.duplicate;
          return (
            <li key={pair.id} className="space-y-3 py-4 text-sm first:pt-0 last:pb-0">
              <div className="flex flex-wrap gap-2">
                <Badge tone={DUPLICATE_KIND[pair.kind].tone}>{DUPLICATE_KIND[pair.kind].label}</Badge>
                <Badge tone={DUPLICATE_STATUS[pair.status].tone}>{DUPLICATE_STATUS[pair.status].label}</Badge>
              </div>
              <div>
                <p className="text-ink">
                  {isDuplicate ? 'Original: ' : 'Entered again: '}
                  <Link to={`/invoices/${other.id}`} className="font-medium text-accent underline">
                    {invoiceName(other)}
                  </Link>
                  {other.vendorName && `, ${other.vendorName}`}
                  {other.total !== null && `, ${invoiceMoney(other.total, other.currency)}`}
                </p>
                <p className="mt-0.5 text-muted">{pair.reason}.</p>
              </div>
              <DuplicateActions pair={pair} />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
