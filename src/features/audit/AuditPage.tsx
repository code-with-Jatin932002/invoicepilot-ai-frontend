import { baseApi, type ListQuery, type Page } from '../../app/baseApi';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { InputField, SelectField } from '../../components/ui/Field';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { formatDateTime } from '../../lib/format';
import { invoiceName } from '../invoices/api';
import { fieldLabel } from '../invoices/fields';

interface AuditEntry {
  id: string;
  description: string;
  note: string | null;
  actorName: string | null;
  changedFields: string[];
  createdAt: string;
  invoice: { id: string; invoiceNumber: string | null; vendorName: string | null; fileName: string | null };
}

const auditApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAudit: build.query<Page<AuditEntry>, ListQuery>({
      query: (params) => ({ url: '/audit-log', params }),
      providesTags: ['Audit', 'Invoice', 'Approval'],
    }),
  }),
});

const columns: Column<AuditEntry>[] = [
  { header: 'Invoice', cell: (e) => invoiceName(e.invoice) },
  { header: 'Vendor', cell: (e) => e.invoice.vendorName ?? 'Not set' },
  {
    header: 'What happened',
    cell: (e) => (
      <>
        {e.description}
        {e.changedFields.length > 0 && e.actorName && `: ${e.changedFields.map(fieldLabel).join(', ')}`}
        {e.note && <span className="block text-muted">“{e.note}”</span>}
      </>
    ),
  },
  { header: 'By', cell: (e) => e.actorName ?? 'System' },
  { header: 'When', cell: (e) => <span className="whitespace-nowrap">{formatDateTime(e.createdAt)}</span> },
];

const GROUPS = [
  { value: '', label: 'Everything' },
  { value: 'DECISIONS', label: 'Decisions and payments' },
  { value: 'WORKFLOW', label: 'All approval steps' },
  { value: 'CHANGES', label: 'Files and details' },
];

export function Component() {
  const list = useListParams();
  const query = auditApi.useListAuditQuery(list.query);
  return (
    <>
      <PageHeader title="Audit trail" description="Everything that happened to your invoices. Entries cannot be changed." />
      <FilterBar list={list} searchLabel="Search invoice, vendor or person">
        <div className="w-52">
          <SelectField
            label="Show"
            hideLabel
            value={list.get('group')}
            onChange={(e) => list.set('group', e.target.value)}
            options={GROUPS}
          />
        </div>
        {(['from', 'to'] as const).map((name) => (
          <label key={name} className="flex items-center gap-2 text-sm text-muted">
            {name === 'from' ? 'From' : 'to'}
            <div className="w-40">
              <InputField
                label={name === 'from' ? 'From' : 'To'}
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
              <EmptyState title={list.isFiltered ? 'Nothing matches these filters' : 'Nothing has happened yet'} />
            ) : (
              <>
                <DataTable caption="Audit trail" rows={items} columns={columns} rowLink={(e) => `/invoices/${e.invoice.id}`} />
                <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
              </>
            )
          }
        </QueryView>
      </Panel>
    </>
  );
}
