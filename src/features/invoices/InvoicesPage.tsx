import { Upload } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { useCan } from '../auth/hooks';
import { invoicesApi, invoiceStatusOptions, useListInvoicesQuery } from './api';
import { InvoiceTable } from './InvoiceTable';

export function Component() {
  const list = useListParams();
  const { data: known } = invoicesApi.endpoints.listInvoices.useQueryState(list.query);
  const isProcessing = known?.items.some((invoice) => invoice.status === 'PROCESSING');
  const query = useListInvoicesQuery(list.query, { pollingInterval: isProcessing ? 4000 : 0 });
  const can = useCan();
  const upload = can('invoice:upload') && (
    <ButtonLink to="/invoices/upload">
      <Upload size={16} aria-hidden />
      Upload invoices
    </ButtonLink>
  );

  return (
    <>
      <PageHeader title="Invoices" actions={upload} />
      <FilterBar list={list} searchLabel="Search number, vendor or file" statusOptions={invoiceStatusOptions}>
        {(['issuedFrom', 'issuedTo'] as const).map((name) => (
          <label key={name} className="flex items-center gap-2 text-sm text-muted">
            {name === 'issuedFrom' ? 'Issued from' : 'to'}
            <div className="w-40">
              <InputField
                label={name === 'issuedFrom' ? 'Issued from' : 'Issued to'}
                hideLabel
                type="date"
                value={list.get(name)}
                onChange={(e) => list.set(name, e.target.value)}
              />
            </div>
          </label>
        ))}
      </FilterBar>
      <Panel flush>
        <QueryView query={query}>
          {({ items, total, pageSize }) =>
            items.length === 0 ? (
              <EmptyState
                title={list.isFiltered ? 'No invoices match these filters' : 'No invoices yet'}
                action={!list.isFiltered && upload}
              >
                {!list.isFiltered && 'Upload a PDF or photo to add your first invoice.'}
              </EmptyState>
            ) : (
              <>
                <InvoiceTable invoices={items} caption="Invoices" />
                <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
              </>
            )
          }
        </QueryView>
      </Panel>
    </>
  );
}
